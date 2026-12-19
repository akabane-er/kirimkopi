// /ketentuan: the terms page the Midtrans reviewer reads. No design file: public page styles, one text column.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { Controls, PublicFooter } from "./CreatorPage";
import { loadPage, type PageData } from "./page";
import { BTN_PRIMARY, SKELETON } from "./components/classes";
import { Icon } from "./components/Icon";

const SECTIONS = ["about", "refunds", "data"] as const;

export function Ketentuan() {
	const { t } = useTranslation();
	const [data, setData] = useState<PageData | null>(null);
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		loadPage().then(setData, () => setFailed(true));
	}, []);

	const profile = data?.profile;
	const name = profile?.name || "KirimKopi";
	const vars = { name, legalName: profile?.legalName || name };
	const contact = profile && {
		legalName: profile.legalName,
		email: profile.email && <a href={`mailto:${profile.email}`}>{profile.email}</a>,
		whatsapp: profile.whatsapp && <a href={`https://wa.me/${profile.whatsapp.replace(/\D/g, "").replace(/^0/, "62")}`}>{profile.whatsapp}</a>,
		city: profile.city,
	};

	return (
		<>
			<title>{t("public.terms.pageTitle", { name })}</title>
			<header className="relative min-h-16">
				<Controls />
			</header>
			<main className="mx-auto grid max-w-prose gap-8 px-gutter pt-6 pb-12">
				<div className="grid gap-3">
					<Link to="/" className="inline-flex items-center gap-1.5 justify-self-start text-sm">
						<Icon name="arrow-left" className="size-4" />
						{t("public.terms.back", { name })}
					</Link>
					<h1>{t("public.terms.title")}</h1>
					<p className="text-muted">{t("public.terms.lead", { name })}</p>
				</div>

				{failed ? (
					<div role="alert" className="grid justify-items-start gap-3">
						<p>{t("public.loadError.body")}</p>
						<button type="button" onClick={() => location.reload()} className={BTN_PRIMARY}>
							<Icon name="refresh" className="size-4" />
							{t("public.loadError.retry")}
						</button>
					</div>
				) : !data ? (
					<div aria-busy="true" aria-label={t("public.loading")} className="grid gap-3">
						{[1, 2, 3, 4].map((n) => (
							<span key={n} aria-hidden="true" className={`${SKELETON} h-4 rounded-sm`} />
						))}
					</div>
				) : (
					<>
						{SECTIONS.map((s) => (
							<section key={s} aria-labelledby={`t-${s}`} className="grid gap-3">
								<h2 id={`t-${s}`} className="text-xl">
									{t(`public.terms.${s}.title`)}
								</h2>
								{(t(`public.terms.${s}.p`, { ...vars, returnObjects: true }) as string[]).map((p) => (
									<p key={p}>{p}</p>
								))}
							</section>
						))}
						<section aria-labelledby="t-notAllowed" className="grid gap-3">
							<h2 id="t-notAllowed" className="text-xl">
								{t("public.terms.notAllowed.title")}
							</h2>
							<p>{t("public.terms.notAllowed.intro")}</p>
							<ul className="grid list-disc gap-1 pl-6">
								{(t("public.terms.notAllowed.items", { returnObjects: true }) as string[]).map((item) => (
									<li key={item}>{item}</li>
								))}
							</ul>
						</section>
						<section aria-labelledby="t-contact" className="grid gap-3">
							<h2 id="t-contact" className="text-xl">
								{t("public.terms.contact.title")}
							</h2>
							<dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2">
								{(["legalName", "email", "whatsapp", "city"] as const).map((f) => (
									<div key={f} className="contents">
										<dt className="text-muted">{t(`public.terms.contact.${f}`)}</dt>
										<dd className="[overflow-wrap:anywhere]">
											{contact?.[f] || <span className="text-muted">{t("public.terms.contact.missing")}</span>}
										</dd>
									</div>
								))}
							</dl>
						</section>
					</>
				)}
			</main>
			{data && <PublicFooter credit={profile?.credit !== false} />}
		</>
	);
}
