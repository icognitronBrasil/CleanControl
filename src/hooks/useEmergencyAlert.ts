import toast from 'react-hot-toast';
import { useEffect, useRef } from 'react';

export function useEmergencyAlert(isActive: boolean) {
 const audioCtxRef = useRef<AudioContext | null>(null);
 const intervalRef = useRef<number | null>(null);

 useEffect(() => {
 if (!isActive) {
 if (intervalRef.current) window.clearInterval(intervalRef.current);
 if (audioCtxRef.current) {
 audioCtxRef.current.close().catch(() => {});
 audioCtxRef.current = null;
 }
 return;
 }

 try {
 const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
 audioCtxRef.current = new AudioCtx();
 } catch (e) {
 console.warn('AudioContext not supported');
 return;
 }

 const playBeep = () => {
 if (!audioCtxRef.current) return;
 const ctx = audioCtxRef.current;
 
 if (ctx.state === 'suspended') {
 ctx.resume();
 }

 const osc = ctx.createOscillator();
 const gain = ctx.createGain();
 
 osc.connect(gain);
 gain.connect(ctx.destination);

 osc.type = 'square';
 osc.frequency.setValueAtTime(800, ctx.currentTime);
 osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.4);

 gain.gain.setValueAtTime(0.1, ctx.currentTime);
 gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);

 osc.start(ctx.currentTime);
 osc.stop(ctx.currentTime + 0.4);
 };

 intervalRef.current = window.setInterval(playBeep, 800);
 playBeep();

 return () => {
 if (intervalRef.current) window.clearInterval(intervalRef.current);
 if (audioCtxRef.current) {
 audioCtxRef.current.close().catch(() => {});
 }
 };
 }, [isActive]);
}
