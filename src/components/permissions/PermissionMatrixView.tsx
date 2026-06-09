"use client";

import { useMemo } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import {
  usePermissionMatrix,
  useSetPermission,
} from "@/features/permissions/queries";
import type {
  PermissionMatrix,
  PermissionMeta,
} from "@/features/permissions/service";
import styles from "./permissions.module.css";

type CellChoice = "default" | "allow" | "deny";

function groupByCategory(perms: PermissionMeta[]): [string, PermissionMeta[]][] {
  const map = new Map<string, PermissionMeta[]>();
  for (const p of perms) {
    const list = map.get(p.category) ?? [];
    list.push(p);
    map.set(p.category, list);
  }
  return [...map.entries()];
}

export function PermissionMatrixView({
  initial,
}: {
  initial: PermissionMatrix;
}) {
  const { data } = usePermissionMatrix(initial);
  const setPermission = useSetPermission();
  const matrix = data ?? initial;
  const grouped = useMemo(
    () => groupByCategory(matrix.permissions),
    [matrix.permissions],
  );

  return (
    <>
      <PageHeader
        title="Permissions"
        subtitle="Override role defaults per user. The Owner always has full access."
      />

      {matrix.rows.map((row) => {
        const isOwner = row.role === "OWNER";
        return (
          <Card key={row.userId} className={styles.userCard}>
            <CardHeader
              title={row.name}
              action={<Badge tone="navy">{row.role.replace(/_/g, " ")}</Badge>}
            />
            <CardBody>
              {isOwner ? (
                <div className={styles.lockNote}>
                  🔒 The Owner has every permission and cannot be restricted.
                </div>
              ) : (
                grouped.map(([category, perms]) => (
                  <div key={category}>
                    <div className={styles.categoryHead}>{category}</div>
                    {perms.map((perm) => {
                      const cell = row.cells[perm.key];
                      const choice: CellChoice = !cell
                        ? "default"
                        : cell.isOverride
                          ? cell.effective
                            ? "allow"
                            : "deny"
                          : "default";
                      return (
                        <div key={perm.key} className={styles.permRow}>
                          <div className={styles.permInfo}>
                            <div className={styles.permLabel}>
                              {perm.label}{" "}
                              {cell?.isOverride && (
                                <span className={styles.override}>· override</span>
                              )}
                            </div>
                            <div className={styles.permKey}>
                              {cell?.effective ? "Allowed" : "Denied"} by{" "}
                              {choice === "default" ? "role" : "override"}
                            </div>
                          </div>
                          <div className={styles.segment}>
                            {(["default", "allow", "deny"] as CellChoice[]).map(
                              (opt) => {
                                const active = choice === opt;
                                const cls = [
                                  styles.segBtn,
                                  active && opt === "allow"
                                    ? styles.activeAllow
                                    : "",
                                  active && opt === "deny"
                                    ? styles.activeDeny
                                    : "",
                                  active && opt === "default"
                                    ? styles.activeDefault
                                    : "",
                                ]
                                  .filter(Boolean)
                                  .join(" ");
                                return (
                                  <button
                                    key={opt}
                                    className={cls}
                                    disabled={setPermission.isPending}
                                    onClick={() =>
                                      setPermission.mutate({
                                        userId: row.userId,
                                        key: perm.key,
                                        state: opt,
                                      })
                                    }
                                  >
                                    {opt === "default"
                                      ? "Default"
                                      : opt === "allow"
                                        ? "Allow"
                                        : "Deny"}
                                  </button>
                                );
                              },
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
            </CardBody>
          </Card>
        );
      })}
    </>
  );
}
