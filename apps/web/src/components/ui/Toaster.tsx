"use client";

import { Toaster as SonnerToaster } from "sonner";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  LoaderCircle,
} from "lucide-react";

export default function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      theme="dark"
      duration={3000}
      visibleToasts={4}
      closeButton
      expand={false}
      richColors={false}
      gap={12}
      offset={24}
      icons={{
        success: <CheckCircle2 className="h-5 w-5 text-emerald-400" />,
        error: <XCircle className="h-5 w-5 text-rose-400" />,
        warning: <AlertTriangle className="h-5 w-5 text-amber-400" />,
        info: <Info className="h-5 w-5 text-sky-400" />,
        loading: (
          <LoaderCircle className="h-5 w-5 animate-spin text-rose-400" />
        ),
      }}
      toastOptions={{
        classNames: {
          toast:
            "!flex !items-start !gap-3 !rounded-2xl !border !border-rose-400/20 !bg-[#10101a] !px-4 !py-4 !shadow-2xl !shadow-black/40 !backdrop-blur-xl !text-white",
          title: "!text-sm !font-bold !tracking-wide !text-white",
          description: "!mt-1 !text-xs !leading-relaxed !text-slate-400",
          actionButton:
            "!rounded-lg !bg-rose-500 !px-3 !py-2 !text-xs !font-semibold !text-white hover:!bg-rose-400",
          cancelButton:
            "!rounded-lg !bg-white/10 !px-3 !py-2 !text-xs !text-slate-300",
          closeButton:
            "!border-white/10 !bg-white/5 !text-slate-400 hover:!bg-white/10 hover:!text-white",
        },
      }}
    />
  );
}
