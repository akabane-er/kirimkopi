import { Route, Routes } from "react-router";
import { useTranslation } from "react-i18next";
import { AdminGate, Login } from "./Admin";
import { CreatorPage } from "./CreatorPage";
import { Ketentuan } from "./Ketentuan";
import { Setup } from "./Setup";
import { TipStatus } from "./TipStatus";

// A bare page with just a title (not found).
function Page({ title }: { title: string }) {
	return (
		<main className="mx-auto max-w-form p-gutter">
			<h1>{title}</h1>
		</main>
	);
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
			<Route path="/ketentuan" element={<Ketentuan />} />
			<Route path="/setup" element={<Setup />} />
			<Route path="/admin/login" element={<Login />} />
			<Route path="/admin/*" element={<AdminGate />} />
			<Route path="*" element={<NotFound />} />
		</Routes>
	);
}
