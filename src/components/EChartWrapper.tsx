import React, { useEffect, useRef } from "react";
import * as echarts from "echarts";

interface EChartWrapperProps {
  option: echarts.EChartsOption;
  style?: React.CSSProperties;
  className?: string;
}

echarts.registerTheme("wao", {
  color: ["#910033", "#5539b2", "#4db27b", "#a27391", "#8576bd"],
  backgroundColor: "transparent",
  textStyle: {
    color: "#24212a",
    fontFamily:
      '"Helvetica Now Display", "Helvetica Neue", Helvetica, Arial, sans-serif',
  },
  categoryAxis: {
    axisLine: { lineStyle: { color: "#d7d1da" } },
    axisLabel: { color: "#655d69" },
    splitLine: { lineStyle: { color: "#e7e3e9" } },
  },
  valueAxis: {
    axisLine: { lineStyle: { color: "#d7d1da" } },
    axisLabel: { color: "#655d69" },
    splitLine: { lineStyle: { color: "#e7e3e9" } },
  },
  legend: { textStyle: { color: "#3f3945" } },
  tooltip: {
    backgroundColor: "#ffffff",
    borderColor: "#e7e3e9",
    textStyle: { color: "#24212a" },
  },
});

export const EChartWrapper: React.FC<EChartWrapperProps> = ({
  option,
  style,
  className,
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    if (!chartInstance.current) {
      chartInstance.current = echarts.init(chartRef.current, "wao", {
        renderer: "canvas",
      });
    }

    chartInstance.current.setOption(option, true);

    const handleResize = () => {
      chartInstance.current?.resize();
    };

    window.addEventListener("resize", handleResize);
    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(handleResize);
    resizeObserver?.observe(chartRef.current);

    return () => {
      window.removeEventListener("resize", handleResize);
      resizeObserver?.disconnect();
    };
  }, [option]);

  useEffect(() => {
    return () => {
      chartInstance.current?.dispose();
      chartInstance.current = null;
    };
  }, []);

  return (
    <div
      ref={chartRef}
      style={{ width: "100%", height: "300px", ...style }}
      className={className}
    />
  );
};
