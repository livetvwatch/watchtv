"use client";

import React, { useEffect, useRef } from "react";
import { Channel } from "@/lib/types";
import { Radio, Music2 } from "lucide-react";

interface AudioVisualizerProps {
  channel: Channel;
  isPlaying: boolean;
}

export function AudioVisualizer({ channel, isPlaying }: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let phase = 0;

    const render = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      const width = canvas.width;
      const height = canvas.height;

      ctx.clearRect(0, 0, width, height);

      if (isPlaying) {
        phase += 0.05;
      }

      // Draw subtle background radial gradient
      const bgGrad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        20,
        width / 2,
        height / 2,
        Math.max(width, height) / 1.5
      );
      bgGrad.addColorStop(0, "rgba(20, 24, 38, 0.95)");
      bgGrad.addColorStop(1, "rgba(8, 12, 20, 1)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Draw animated frequency wave bars
      const numBars = 48;
      const barWidth = width / numBars - 4;
      const centerY = height * 0.72;

      for (let i = 0; i < numBars; i++) {
        const x = i * (barWidth + 4) + 2;
        // Generate pseudo-frequency height based on sin waves and phase
        const wave1 = Math.sin(i * 0.2 + phase);
        const wave2 = Math.cos(i * 0.35 - phase * 0.8);
        const factor = isPlaying ? Math.abs(wave1 * wave2) : 0.05;
        const barHeight = Math.max(6, factor * (height * 0.35));

        const barGrad = ctx.createLinearGradient(x, centerY - barHeight, x, centerY + barHeight);
        barGrad.addColorStop(0, channel.themeColor || "#e11d48");
        barGrad.addColorStop(0.5, "#9333ea");
        barGrad.addColorStop(1, "rgba(59, 130, 246, 0.2)");

        ctx.fillStyle = barGrad;
        ctx.beginPath();
        ctx.roundRect(x, centerY - barHeight / 2, barWidth, barHeight, 4);
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [channel, isPlaying]);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Floating Center Badge */}
      <div className="relative z-10 flex flex-col items-center gap-3">
        <div className="relative flex items-center justify-center w-24 h-24 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 p-2 shadow-2xl">
          <div
            className="w-full h-full rounded-xl flex items-center justify-center font-black text-2xl text-white shadow-inner"
            style={{ backgroundColor: channel.themeColor || "#e11d48" }}
          >
            {channel.name.slice(0, 3)}
          </div>
          <div className="absolute -top-2 -right-2 p-1.5 rounded-full bg-purple-600 text-white shadow-lg">
            <Radio className="w-4 h-4 animate-pulse" />
          </div>
        </div>

        <div className="text-center">
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 uppercase tracking-wider">
            Audio Radio Mode
          </span>
          <h2 className="text-xl font-extrabold text-white mt-1.5">
            {channel.nameBn} ({channel.name})
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {isPlaying ? "Streaming high-definition live sound" : "Paused"}
          </p>
        </div>
      </div>
    </div>
  );
}

