import { handleRegister } from "@backend/lib/register-handler";

export async function POST(req: Request) {
  return handleRegister(req);
}
