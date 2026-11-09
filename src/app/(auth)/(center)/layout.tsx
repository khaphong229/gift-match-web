export default function CenteredLayout(props: { children: React.ReactNode }) {
  return <main className="min-h-screen w-full">{props.children}</main>;
}
