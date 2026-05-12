import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
} from "recharts";
import type { SubScores } from "@/lib/api";

export default function SubScoreRadar({ sub }: { sub: SubScores }) {
  const data = [
    { metric: "Soil", value: sub.soil },
    { metric: "Yield", value: sub.yield },
    { metric: "Water", value: sub.water },
    { metric: "Legal", value: sub.legal },
    { metric: "Climate", value: sub.climate },
    { metric: "Ops", value: sub.operational },
  ];
  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="52%" outerRadius="78%" data={data}>
          <PolarGrid stroke="#E7E5DD" />
          <PolarAngleAxis
            dataKey="metric"
            tick={{ fill: "#6B7368", fontSize: 11, fontFamily: "IBM Plex Sans" }}
          />
          <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            name="FarmScore"
            dataKey="value"
            stroke="#2D5016"
            fill="#2D5016"
            fillOpacity={0.22}
            strokeWidth={2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
