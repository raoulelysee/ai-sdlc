import { memo } from "react";
import type { Deal } from "../../api/types";
import { LateTag } from "../../components/ui/bits";
import { formatDate, isLate } from "../../lib/dates";
import { formatMoney } from "../../lib/money";
import { isOpen } from "../../lib/stages";

/** A pipeline card (final-pipeline.html): value and probability, name, organization · contact, close date. */
export const CardBody = memo(function CardBody({ deal, today }: { deal: Deal; today: string }) {
  const late = isLate(deal.stage, deal.close_date, today);
  const who = [deal.organization_name ?? "No organization", deal.contact_name].filter(Boolean).join(" · ");
  return (
    <>
      <div className="vrow">
        <span className="val">{formatMoney(deal.value)}</span>
        {isOpen(deal.stage) && <span className="pr">{deal.probability}%</span>}
      </div>
      <div className="t" title={deal.name}>
        {deal.name}
      </div>
      <div className="o" title={who}>
        {who}
      </div>
      <div className="d">
        <span className={late ? "late-date" : undefined}>{formatDate(deal.close_date)}</span>
        {late && <LateTag />}
      </div>
    </>
  );
});

export function cardClass(deal: Deal, today: string) {
  return `card${isLate(deal.stage, deal.close_date, today) ? " late" : ""}`;
}
