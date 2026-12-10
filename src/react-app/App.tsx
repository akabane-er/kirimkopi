import { Route, Routes, useParams } from "react-router";

// Placeholder pages; each one is built in its own ticket.
function Page({ title }: { title: string }) {
	return (
		<main className="mx-auto max-w-xl p-4">
			<h1 className="text-2xl font-semibold">{title}</h1>
		</main>
	);
}

function TipStatus() {
	const { orderId } = useParams();
	return <Page title={`Tip ${orderId}`} />;
}

export default function App() {
	return (
		<Routes>
			<Route path="/" element={<Page title="kirimkopi" />} />
			<Route path="/tip/:orderId" element={<TipStatus />} />
			<Route path="/ketentuan" element={<Page title="Ketentuan" />} />
			<Route path="/setup" element={<Page title="Setup" />} />
			<Route path="/admin/*" element={<Page title="Admin" />} />
			<Route path="*" element={<Page title="Halaman tidak ditemukan" />} />
		</Routes>
	);
}
