/** Icon from the sprite in public/icons.svg (24×24, stroke = currentColor). */
export function Icon({ name, className = "size-5" }: { name: string; className?: string }) {
	return (
		<svg className={className} aria-hidden="true">
			<use href={`/icons.svg#kk-${name}`} />
		</svg>
	);
}
