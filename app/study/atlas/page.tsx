import { redirect } from 'next/navigation';

export default function UnolgyAtlasRedirectPage({
  searchParams,
}: {
  searchParams?: { domain?: string; item?: string };
}) {
  const params = new URLSearchParams({ mode: 'atlas' });
  if (searchParams?.domain) params.set('domain', searchParams.domain);
  if (searchParams?.item) params.set('item', searchParams.item);
  redirect(`/knowledge-graph?${params.toString()}`);
}
