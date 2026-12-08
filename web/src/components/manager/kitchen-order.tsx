import { RATION } from "@/lib/dishes";
import type { MealType } from "@/lib/format";

/** Converts the predicted headcount into raw quantities for the cook */
export function KitchenOrder({ plates, meal }: { plates: number; meal: MealType }) {
  const withBuffer = plates * 1.05;
  return (
    <div className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/10">
      <p className="mb-2 font-hand text-[17px] leading-none text-[#f6d77a]">Kitchen order · {plates} plates + 5%</p>
      <p className="-mt-1 mb-2 text-[11px] text-white/55">Raw quantities for the cooks</p>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5">
        {RATION[meal].map((r) => {
          const qty = withBuffer * r.perPlate;
          const shown = r.digits ? qty.toFixed(r.digits) : Math.ceil(qty).toLocaleString("en-IN");
          return (
            <li key={r.item} className="flex items-center gap-2 text-[13px]">
              <span className="text-[15px]">{r.icon}</span>
              <span className="flex-1 truncate text-white/75">{r.item}</span>
              <span className="num font-semibold">{shown} {r.unit}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
