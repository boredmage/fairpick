import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { PickClient } from "./PickClient";

export const dynamic = "force-dynamic";

export default async function PickPage(
  props: {
    params: Promise<{ token: string }>;
  }
) {
  const params = await props.params;
  const member = await prisma.member.findUnique({
    where: { inviteToken: params.token },
    include: { group: true },
  });
  if (!member) notFound();

  return (
    <PickClient
      token={params.token}
      initial={{
        memberName: member.name,
        pickedNumber: member.pickedNumber,
        group: {
          name: member.group.name,
          totalSlots: member.group.totalSlots,
          pickingOpen: member.group.pickingOpen,
          showMembers: member.group.showMembers,
        },
      }}
    />
  );
}
