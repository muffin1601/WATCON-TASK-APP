import { z } from "zod";

export const setPermissionSchema = z.object({
  userId: z.string().min(1),
  key: z.string().min(1),
  // allow -> explicit grant, deny -> explicit block, default -> remove override
  state: z.enum(["allow", "deny", "default"]),
});
export type SetPermissionInput = z.infer<typeof setPermissionSchema>;
