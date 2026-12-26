import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionHref?: string;
}

export default function SectionHeading({
  title,
  subtitle,
  actionLabel,
  actionHref,
}: SectionHeadingProps) {
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 className="relative inline-block text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {title}
          <span className="absolute -bottom-2 left-0 h-[3px] w-12 rounded-full bg-gradient-to-r from-rose-500 to-pink-400" />
        </h2>

        {subtitle && (
          <p className="mt-4 text-sm text-slate-400 sm:text-base">
            {subtitle}
          </p>
        )}
      </div>

      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="group flex shrink-0 items-center gap-2 text-sm font-semibold text-rose-300 transition hover:text-rose-200"
        >
          {actionLabel}
          <ArrowRight
            size={16}
            className="transition-transform duration-300 group-hover:translate-x-1"
          />
        </Link>
      )}
    </div>
  );
}