import { Route, Routes, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { AdminGate, Login } from "./Admin";
import { CreatorPage } from "./CreatorPage";
import { Setup } from "./Setup";

// Placeholder pages; each one is built in its own ticket.
function Page({ title }: { title: string }) {
	return (
		<main className="mx-auto max-w-form p-gutter">
			<h1>{title}</h1>
		</main>
	);
}

function TipStatus() {
	const { orderId } = useParams();
	return <Page title={`Tip ${orderId}`} />;
}

function NotFound() {
	const { t } = useTranslation();
	return <Page title={t("common.notFound")} />;
}

export default function App() {
	return (
		<Routes>
			<Route path="/" element={<CreatorPage />} />
			<Route path="/tip/:orderId" element={<TipStatus />} />
			<Route path="/ketentuan" element={<Page title="Ketentuan" />} />
			<Route path="/setup" element={<Setup />} />
			<Route path="/admin/login" element={<Login />} />
			<Route path="/admin/*" element={<AdminGate />} />
			<Route path="*" element={<NotFound />} />
		</Routes>
	);
}
