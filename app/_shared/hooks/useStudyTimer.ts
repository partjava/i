'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from './useAuth';
import { initialClock, subscribeClock } from '../lib/study-clock';

export function useStudyTimer({ autoStart = true, category = '', technology = '', navbar = false } = {}) {
  const { data: session, status } = useAuth();
  const owner = session?.user?.id || '';
  const [state, setState] = useState(initialClock);
  const actions = useRef<ReturnType<typeof subscribeClock> | null>(null);
  useEffect(() => {
    if (status === 'loading' || (navbar && !owner)) {
      setState(initialClock());
      return;
    }
    const subscription = subscribeClock(owner, {
      category, technology, editor: !navbar, notify: setState,
    }, autoStart);
    actions.current = subscription;
    return () => {
      subscription.detach();
      actions.current = null;
    };
  }, [owner, status, category, technology, navbar, autoStart]);

  const totalSeconds = state.elapsed;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const seconds = totalSeconds % 60;
  return {
    hours, minutes, seconds, totalSeconds, day: state.day, todaySeconds: state.today,
    isActive: state.active, running: state.running,
    formattedTime: [hours, minutes, seconds].map(n => String(n).padStart(2, '0')).join(':'),
    start: () => actions.current?.start(),
    pause: () => actions.current?.pause(),
    reset: () => actions.current?.reset(),
    recordStudyTime: () => actions.current?.save() ?? Promise.resolve(false),
  };
}
