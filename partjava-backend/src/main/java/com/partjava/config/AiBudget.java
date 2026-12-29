package com.partjava.config;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/** Atomic admission across Java and gateway instances. Leases survive neither crashes nor disconnects. */
@Component
public class AiBudget extends OncePerRequestFilter {
    private final StringRedisTemplate redis;
    private final String token;
    private final int units;
    private final Map<String, Window> local = new ConcurrentHashMap<>();
    private static final DefaultRedisScript<Long> SCRIPT = new DefaultRedisScript<>("""
        local now = tonumber(redis.call('TIME')[1])
        redis.call('ZREMRANGEBYSCORE',KEYS[1],'-inf',now)
        if ARGV[1]=='release' then
            redis.call('ZREM',KEYS[1],ARGV[2])
            return 1
        end
        if tonumber(ARGV[3])>tonumber(ARGV[4]) then return 0 end
        if redis.call('ZCARD',KEYS[1])>=4 then return 0 end
        if tonumber(redis.call('GET',KEYS[2]) or '0')>=30 then return 0 end
        if redis.call('EXISTS',KEYS[2])==1 and tonumber(redis.call('GET',KEYS[3]) or '0')+tonumber(ARGV[3])>tonumber(ARGV[4]) then return 0 end
        redis.call('ZADD',KEYS[1],now+255,ARGV[2])
        redis.call('EXPIRE',KEYS[1],260)
        if redis.call('INCR',KEYS[2])==1 then
            redis.call('EXPIRE',KEYS[2],60)
            redis.call('DEL',KEYS[3])
        end
        redis.call('INCRBY',KEYS[3],ARGV[3])
        redis.call('EXPIRE',KEYS[3],60)
        return 1
        """, Long.class);

    public AiBudget(StringRedisTemplate redis, @Value("${AI_INTERNAL_TOKEN:}") String token,
                    @Value("${AI_INPUT_UNITS_PER_MINUTE:2097152}") int units) {
        this.redis = redis;
        this.token = token;
        this.units = units;
    }

    static class Window {
        volatile long reset;
        int count, spent;
        final Map<String,Long> active = new HashMap<>();
        synchronized boolean apply(long now, String id, int cost, int limit, boolean release) {
            active.values().removeIf(exp -> exp <= now);
            if (release) { active.remove(id); return true; }
            if (now >= reset) { reset = now + 60000; count = spent = 0; }
            if (count >= 30 || active.size() >= 4 || cost > limit - spent) return false;
            count++;
            spent += cost;
            active.put(id, now + 255000);
            return true;
        }
    }

    private boolean admit(String key, String id, int cost, boolean release) {
        if (release) {
            Window fallback = local.get(key);
            if (fallback != null) fallback.apply(System.currentTimeMillis(), id, 0, units, true);
        }
        String base = "partjava:ai:{" + key + "}";
        try {
            return Long.valueOf(1).equals(redis.execute(SCRIPT,
                List.of(base+":active", base+":count", base+":units"),
                release ? "release" : "start", id, Integer.toString(cost), Integer.toString(units)));
        } catch (org.springframework.dao.DataAccessException unavailable) {
            if (release) return true;
            long now = System.currentTimeMillis();
            if (local.size() >= 4096) {
                local.values().removeIf(w -> w.reset + 255000 < now);
                if (local.size() >= 4096 && !local.containsKey(key)) return false;
            }
            return local.computeIfAbsent(key, k -> new Window()).apply(now,id,cost,units,release);
        }
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest req) {
        return !"POST".equals(req.getMethod()) ||
            !req.getRequestURI().matches("/api/ai/(budget|(?:chat|assistant)(?:/stream)?)/?");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        boolean gateway = req.getRequestURI().startsWith("/api/ai/budget");
        String id = UUID.randomUUID().toString();
        String address = req.getRemoteAddr();
        long size = req.getContentLengthLong();
        boolean release = false;
        if (gateway) {
            String supplied = req.getHeader("X-Agent-Token");
            if (token.isBlank() || supplied == null || !MessageDigest.isEqual(
                    token.getBytes(StandardCharsets.UTF_8), supplied.getBytes(StandardCharsets.UTF_8))) {
                res.sendError(403); return;
            }
            id = req.getHeader("X-Request-Id");
            address = req.getHeader("X-Agent-Client");
            if (id == null || !id.matches("[a-f0-9-]{36}") || address == null ||
                    !address.matches("[a-zA-Z0-9:.]{1,64}")) { res.sendError(400); return; }
            release = "release".equals(req.getHeader("X-Budget-Action"));
            try { size = Long.parseLong(req.getHeader("X-Input-Bytes")); }
            catch (NumberFormatException invalid) { res.sendError(400); return; }
        }
        if (size > 524288) { res.sendError(413); return; }
        String key = req.getAttribute("userId") == null ? "ip:"+address : "u:"+req.getAttribute("userId");
        if (!admit(key, id, size < 0 ? 524288 : (int)size, release)) {
            res.setHeader("Retry-After", "60");
            res.setStatus(429);
            res.setContentType("application/json;charset=UTF-8");
            res.getWriter().write("{\"message\":\"AI 请求过于频繁，请稍后重试\"}");
            return;
        }
        if (gateway) { res.setStatus(204); return; }
        final String lease = id;
        Runnable finish = () -> admit(key,lease,0,true);
        try { chain.doFilter(req,res); }
        finally {
            if (!req.isAsyncStarted()) finish.run();
            else try {
                req.getAsyncContext().addListener(new AsyncListener() {
                    public void onComplete(AsyncEvent e) { finish.run(); }
                    public void onTimeout(AsyncEvent e) { finish.run(); }
                    public void onError(AsyncEvent e) { finish.run(); }
                    public void onStartAsync(AsyncEvent e) { e.getAsyncContext().addListener(this); }
                });
            } catch (IllegalStateException done) { finish.run(); }
        }
    }
}
