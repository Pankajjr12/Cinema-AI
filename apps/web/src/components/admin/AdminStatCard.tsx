import type { LucideIcon } from "lucide-react";

interface AdminStatCardProps {
  title: string;
  value: string | number;
  description: string;
  icon: LucideIcon;
  iconColor?: string;
}

export default function AdminStatCard({
  title,
  value,
  description,
  icon: Icon,
  iconColor = "text-red-400",
}: AdminStatCardProps) {
  return (
    <div className="group rounded-2xl border border-white/[0.07] bg-[#11121a] p-5 transition duration-300 hover:-translate-y-1 hover:border-red-500/20 hover:bg-[#151620]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-gray-400">{title}</p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-white">
            {value}
          </p>
        </div>

        <div className={`rounded-xl bg-white/[0.05] p-3 ${iconColor}`}>
          <Icon size={22} />
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-500">{description}</p>
    </div>
  );
}
