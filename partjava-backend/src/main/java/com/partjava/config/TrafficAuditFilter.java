package com.partjava.config;

import com.partjava.service.TrafficMonitorService;
import jakarta.servlet.AsyncEvent;
import jakarta.servlet.AsyncListener;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletOutputStream;
import jakarta.servlet.WriteListener;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpServletResponseWrapper;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.io.PrintWriter;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;

/**
 * 零拷贝字节计数与 IP 黑名单拦截过滤器。
 * 透传 flush / SSE / HTTP 206 Range 流式响应，不做响应体缓冲。
 */
@Component
public class TrafficAuditFilter extends OncePerRequestFilter {

    private static final String BLOCKED_JSON = "{\"code\":403,\"message\":\"当前 IP 已被限制访问，如有误封请联系管理员\"}";
    private static final long BLOCKED_BYTES = BLOCKED_JSON.getBytes(StandardCharsets.UTF_8).length;

    private final TrafficMonitorService trafficMonitorService;

    public TrafficAuditFilter(TrafficMonitorService trafficMonitorService) {
        this.trafficMonitorService = trafficMonitorService;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String uri = request.getRequestURI();
        if (uri == null) {
            return true;
        }
        return uri.startsWith("/internal/traffic")
                || uri.startsWith("/api/stats/visit")
                || uri.startsWith("/actuator");
    }

    @Override
    protected boolean shouldNotFilterAsyncDispatch() {
        return true;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String path = request.getRequestURI();
        String method = request.getMethod();
        String clientIp = trafficMonitorService.extractClientIp(request);
        String userAgent = request.getHeader("User-Agent");
        String referer = request.getHeader("Referer");
        boolean isAdminRoute = path.startsWith("/api/admin/");

        if (!isAdminRoute && trafficMonitorService.isBlocked(clientIp)) {
            Integer userId = getUserId(request);
            trafficMonitorService.recordApiRequest(
                    clientIp, path, method, HttpServletResponse.SC_FORBIDDEN,
                    BLOCKED_BYTES, 0, userId, userAgent, referer
            );
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.setContentType("application/json;charset=UTF-8");
            response.getOutputStream().write(BLOCKED_JSON.getBytes(StandardCharsets.UTF_8));
            return;
        }

        if (isAdminRoute) {
            filterChain.doFilter(request, response);
            return;
        }

        long startNanos = System.nanoTime();
        ByteCountingResponseWrapper wrapped = new ByteCountingResponseWrapper(response);
        AtomicBoolean recorded = new AtomicBoolean(false);

        Runnable finish = () -> {
            if (!recorded.compareAndSet(false, true)) {
                return;
            }
            Integer userId = getUserId(request);
            int status = wrapped.getStatus();
            long bytes = Math.max(wrapped.getBytesWritten(), wrapped.getDeclaredLength());
            int durationMs = (int) Math.max(0L, (System.nanoTime() - startNanos) / 1_000_000L);
            trafficMonitorService.recordApiRequest(
                    clientIp, path, method, status, bytes, durationMs, userId, userAgent, referer
            );
        };

        try {
            filterChain.doFilter(request, wrapped);
        } finally {
            if (!request.isAsyncStarted()) {
                finish.run();
            } else {
                try {
                    request.getAsyncContext().addListener(new AsyncListener() {
                        @Override
                        public void onComplete(AsyncEvent event) { finish.run(); }
                        @Override
                        public void onTimeout(AsyncEvent event) { finish.run(); }
                        @Override
                        public void onError(AsyncEvent event) { finish.run(); }
                        @Override
                        public void onStartAsync(AsyncEvent event) {
                            event.getAsyncContext().addListener(this);
                        }
                    });
                } catch (IllegalStateException done) {
                    finish.run();
                }
            }
        }
    }

    private static Integer getUserId(HttpServletRequest request) {
        Object attr = request.getAttribute("userId");
        return (attr instanceof Integer id) ? id : null;
    }

    private static final class ByteCountingResponseWrapper extends HttpServletResponseWrapper {
        private final AtomicLong bytesWritten = new AtomicLong(0);
        private final AtomicLong declaredLength = new AtomicLong(0);
        private CountingServletOutputStream outputStream;
        private PrintWriter writer;

        ByteCountingResponseWrapper(HttpServletResponse response) {
            super(response);
        }

        long getBytesWritten() {
            return bytesWritten.get();
        }

        long getDeclaredLength() {
            return declaredLength.get();
        }

        @Override
        public void setContentLength(int len) {
            if (len > 0) {
                declaredLength.set(len);
            }
            super.setContentLength(len);
        }

        @Override
        public void setContentLengthLong(long len) {
            if (len > 0) {
                declaredLength.set(len);
            }
            super.setContentLengthLong(len);
        }

        @Override
        public void setHeader(String name, String value) {
            captureContentLength(name, value);
            super.setHeader(name, value);
        }

        @Override
        public void addHeader(String name, String value) {
            captureContentLength(name, value);
            super.addHeader(name, value);
        }

        private void captureContentLength(String name, String value) {
            if (name != null && "content-length".equalsIgnoreCase(name) && value != null) {
                try {
                    long parsed = Long.parseLong(value.trim());
                    if (parsed > 0) {
                        declaredLength.set(parsed);
                    }
                } catch (NumberFormatException ignored) {
                }
            }
        }

        @Override
        public ServletOutputStream getOutputStream() throws IOException {
            if (writer != null) {
                throw new IllegalStateException("getWriter() has already been called on this response");
            }
            if (outputStream == null) {
                outputStream = new CountingServletOutputStream(super.getOutputStream(), bytesWritten);
            }
            return outputStream;
        }

        @Override
        public PrintWriter getWriter() throws IOException {
            if (outputStream != null) {
                throw new IllegalStateException("getOutputStream() has already been called on this response");
            }
            if (writer == null) {
                writer = new CountingPrintWriter(super.getWriter(), bytesWritten);
            }
            return writer;
        }
    }

    private static final class CountingServletOutputStream extends ServletOutputStream {
        private final ServletOutputStream delegate;
        private final AtomicLong counter;

        CountingServletOutputStream(ServletOutputStream delegate, AtomicLong counter) {
            this.delegate = delegate;
            this.counter = counter;
        }

        @Override
        public void write(int b) throws IOException {
            delegate.write(b);
            counter.incrementAndGet();
        }

        @Override
        public void write(byte[] b) throws IOException {
            delegate.write(b);
            if (b != null) {
                counter.addAndGet(b.length);
            }
        }

        @Override
        public void write(byte[] b, int off, int len) throws IOException {
            delegate.write(b, off, len);
            if (len > 0) {
                counter.addAndGet(len);
            }
        }

        @Override
        public void flush() throws IOException {
            delegate.flush();
        }

        @Override
        public void close() throws IOException {
            delegate.close();
        }

        @Override
        public boolean isReady() {
            return delegate.isReady();
        }

        @Override
        public void setWriteListener(WriteListener writeListener) {
            delegate.setWriteListener(writeListener);
        }
    }

    private static final class CountingPrintWriter extends PrintWriter {
        private final AtomicLong counter;

        CountingPrintWriter(Writer delegate, AtomicLong counter) {
            super(delegate);
            this.counter = counter;
        }

        @Override
        public void write(int c) {
            super.write(c);
            counter.addAndGet(utf8Len(c));
        }

        @Override
        public void write(char[] buf, int off, int len) {
            super.write(buf, off, len);
            if (buf != null && len > 0) {
                long bytes = 0;
                int end = off + len;
                for (int i = off; i < end; i++) {
                    bytes += utf8Len(buf[i]);
                }
                counter.addAndGet(bytes);
            }
        }

        @Override
        public void write(String s, int off, int len) {
            super.write(s, off, len);
            if (s != null && len > 0) {
                long bytes = 0;
                int end = off + len;
                for (int i = off; i < end; i++) {
                    bytes += utf8Len(s.charAt(i));
                }
                counter.addAndGet(bytes);
            }
        }

        private static int utf8Len(int c) {
            if (c < 0x80) return 1;
            if (c < 0x800) return 2;
            return 3;
        }
    }
}
