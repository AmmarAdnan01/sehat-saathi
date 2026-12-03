import { ApiError } from "./api";
import { Reading } from "./health-types";
type SyncStore = Pick<
  typeof import("./health-store"),
  "records" | "putRecord" | "localRecord" | "setting" | "setSetting" | "serial"
>;
export type HealthCall = <T>(
  path: string,
  method?: string,
  body?: unknown,
) => Promise<T>;
export async function syncHealth(
  owner: number,
  call: HealthCall,
  stillActive: () => boolean,
  store: SyncStore,
) {
  const { records, putRecord, localRecord, setting, setSetting, serial } =
    store;
  const pending = await serial(() => records(owner));
  for (const row of pending.filter((r) => r.dirty && !r.conflict)) {
    if (!stillActive()) return;
    try {
      let revision = row.revision;
      if (!revision) {
        const created = await call<{ record: Reading }>(
          "glucose-readings",
          "POST",
          { ...row, deleted: undefined },
        );
        revision = created.record.revision;
        const remote = created.record;
        const same =
          remote.value === row.value &&
          remote.unit === row.unit &&
          Math.floor(Date.parse(remote.measured_at) / 1000) ===
            Math.floor(Date.parse(row.measured_at) / 1000) &&
          remote.timezone_offset === row.timezone_offset &&
          remote.context === row.context &&
          remote.note === row.note;
        if (remote.deleted && row.deleted) {
          await serial(async () => {
            if (stillActive()) await putRecord(owner, localRecord(remote));
          });
          continue;
        }
        if (remote.deleted || !same) {
          await serial(async () => {
            if (!stillActive()) return;
            const current = (await records(owner)).find(
              (r) => r.uuid === row.uuid,
            );
            if (current)
              await putRecord(owner, {
                ...current,
                conflict: remote,
                error: true,
              });
          });
          continue;
        }
        if (!row.deleted) {
          await serial(async () => {
            if (!stillActive()) return;
            const current = (await records(owner)).find(
              (r) => r.uuid === row.uuid,
            );
            if (!current) return;
            await putRecord(
              owner,
              current.generation === row.generation
                ? localRecord(created.record)
                : { ...current, revision },
            );
          });
          continue;
        }
      }
      const response = await call<{ record: Reading }>(
        `glucose-readings/${row.uuid}`,
        row.deleted ? "DELETE" : "PUT",
        {
          ...row,
          revision,
          operation_id:
            row.deleted && !row.revision
              ? row.operation_id.slice(0, -1) +
                (row.operation_id.endsWith("0") ? "1" : "0")
              : row.operation_id,
        },
      );
      await serial(async () => {
        if (!stillActive()) return;
        const current = (await records(owner)).find((r) => r.uuid === row.uuid);
        if (!current) return;
        await putRecord(
          owner,
          current.generation === row.generation
            ? localRecord(response.record)
            : { ...current, revision: response.record.revision },
        );
      });
    } catch (e) {
      if (!stillActive()) return;
      if (!(e instanceof ApiError) || e.status === 401 || e.status >= 500)
        throw e;
      await serial(async () => {
        if (!stillActive()) return;
        const current = (await records(owner)).find((r) => r.uuid === row.uuid);
        if (!current) return;
        const remote = (e.data as { record?: Reading }).record;
        await putRecord(owner, {
          ...current,
          conflict: e.status === 409 && remote ? remote : null,
          error: true,
        });
      });
    }
  }
  let cursor = await serial(() => setting(owner, "cursor", "0"));
  let more = true;
  while (more && stillActive()) {
    const page = await call<{
      records: Reading[];
      cursor: string;
      has_more: boolean;
    }>(`glucose-readings/changes?after=${cursor}`);
    await serial(async () => {
      if (!stillActive()) return;
      const local = await records(owner);
      for (const remote of page.records) {
        const current = local.find((r) => r.uuid === remote.uuid);
        if (
          !current?.dirty &&
          (!current || current.revision <= remote.revision)
        ) {
          const next = localRecord(remote);
          await putRecord(owner, next);
          const index = local.findIndex((r) => r.uuid === remote.uuid);
          if (index >= 0) local[index] = next;
          else local.push(next);
        }
      }
      await setSetting(owner, "cursor", page.cursor);
    });
    cursor = page.cursor;
    more = page.has_more;
  }
}
