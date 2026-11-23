import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { keys } from "../../api/hooks";
import type { Deal } from "../../api/types";
import { useToast } from "../../components/ui/Toast";
import { localToday } from "../../lib/dates";
import { applyMove, type Move } from "../../lib/pipeline";
import { stage as stageOf } from "../../lib/stages";

export const MOVE_FAILED = "Couldn't save the move. Try again.";

/** One mutation for every board move: update the cache at once, roll back if the save fails (R7.3). */
export function useMoveDeal() {
  const client = useQueryClient();
  const toast = useToast();
  const listKey = keys.list("deals");

  return useMutation({
    mutationFn: (move: Move) =>
      api<Deal>("POST", `/deals/${move.id}/move`, { stage: move.stage, before_id: move.before_id, after_id: move.after_id }),
    onMutate: async (move) => {
      await client.cancelQueries({ queryKey: listKey, exact: true });
      const snapshot = client.getQueryData<Deal[]>(listKey);
      if (snapshot) client.setQueryData<Deal[]>(listKey, applyMove(snapshot, move, localToday()));
      return { snapshot, before: snapshot?.find((d) => d.id === move.id) };
    },
    onError: (_err, _move, context) => {
      if (context?.snapshot) client.setQueryData(listKey, context.snapshot);
      toast(MOVE_FAILED, { error: true });
    },
    onSuccess: (saved, move, context) => {
      client.setQueryData<Deal[]>(listKey, (list) => list?.map((d) => (d.id === saved.id ? saved : d)));
      if (context?.before && context.before.stage !== move.stage) {
        toast(`${saved.name} moved to ${stageOf(saved.stage).name} · probability now ${saved.probability}%`);
      }
      // Record pages, tables and the dashboard read the same data.
      void client.invalidateQueries({ predicate: (q) => !(q.queryKey.length === 1 && q.queryKey[0] === "deals") });
    },
  });
}
