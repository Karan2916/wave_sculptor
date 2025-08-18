"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type WaveformChartProps = {
  data: number[] | Float32Array;
  title: string;
  isLoading?: boolean;
};

function downsample(data: number[] | Float32Array, targetPoints: number): { x: number; y: number }[] {
  if (data.length <= targetPoints) {
    return Array.from(data).map((y, x) => ({ x, y }));
  }

  const result: { x: number; y: number }[] = [];
  const blockSize = Math.floor(data.length / targetPoints);

  for (let i = 0; i < targetPoints; i++) {
    const blockStart = i * blockSize;
    const blockEnd = blockStart + blockSize;
    const block = data.slice(blockStart, blockEnd);
    
    let max = 0;
    for (let j = 0; j < block.length; j++) {
      if (Math.abs(block[j]) > Math.abs(max)) {
        max = block[j];
      }
    }
    result.push({ x: i, y: max });
  }

  return result;
}

export function WaveformChart({ data, title, isLoading = false }: WaveformChartProps) {
  const chartData = downsample(data, 500);

  return (
    <Card className="w-full shadow-lg h-full flex flex-col">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex-grow">
        <div className="h-48 w-full">
          {isLoading ? (
            <div className="flex h-full w-full items-center justify-center">
              <Skeleton className="h-full w-full" />
            </div>
          ) : data.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
              >
                <XAxis dataKey="x" tick={false} axisLine={false} />
                <YAxis domain={[-1, 1]} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: 'var(--radius)',
                  }}
                  labelFormatter={() => ''}
                  formatter={(value: number) => [value.toFixed(4), "Amplitude"]}
                />
                <defs>
                    <linearGradient id="colorUv" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="y"
                  stroke="hsl(var(--primary))"
                  fill="url(#colorUv)"
                  strokeWidth={2}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground rounded-md border-2 border-dashed">
              <p>No audio data</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
