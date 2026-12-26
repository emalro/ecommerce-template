import ClaimOrder from "@modules/order/components/claim-order"

export default async function ClaimPage({
  params,
}: {
  params: Promise<{ id: string; token: string }>
}) {
  const { id, token } = await params

  return <ClaimOrder id={id} token={token} />
}
