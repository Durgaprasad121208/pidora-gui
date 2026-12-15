import DesignerPage from '@/features/designer/DesignerPage';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DesignerPage id={id} />;
}
