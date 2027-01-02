<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Button, Datepicker, Label } from 'flowbite-svelte';
	import { AngleDownOutline, ClockOutline } from 'flowbite-svelte-icons';
	import {
		formatDate,
		localDate,
		statisticsDateRangeUrl
	} from '#lib/utils/statistics-date-range.js';

	const presets = [
		{ value: 'all', label: 'Gesamter Zeitraum' },
		{ value: 'this-year', label: 'Dieses Jahr' },
		{ value: 'last-year', label: 'Letztes Jahr' },
		{ value: 'last-6-months', label: 'Letzte 6 Monate' },
		{ value: 'last-3-months', label: 'Letzte 3 Monate' }
	];
	let open = $state(false);
	let details: HTMLDetailsElement;
	let range = $derived(page.url.searchParams.get('range') ?? 'all');
	const earliestDate = new Date(1000, 0, 1);
	const latestDate = new Date(9998, 11, 30);
	const calendarClass =
		'max-[340px]:left-1/2 max-[340px]:max-w-[calc(100vw-1rem)] max-[340px]:-translate-x-1/2 max-[340px]:overflow-x-auto';
	let from = $state<Date>();
	let to = $state<Date>();
	let fromInput = $state<HTMLInputElement>();
	let toInput = $state<HTMLInputElement>();
	let rangeLabel = $derived(
		range === 'custom'
			? `${page.url.searchParams.get('from')} – ${page.url.searchParams.get('to')}`
			: (presets.find((preset) => preset.value === range)?.label ?? 'Gesamter Zeitraum')
	);

	$effect(() => {
		open = false;
		const fromValue = page.url.searchParams.get('from');
		const toValue = page.url.searchParams.get('to');
		from = fromValue ? localDate(fromValue) : undefined;
		to = toValue ? localDate(toValue) : undefined;
		const selected = page.url.searchParams.get('range');
		if (selected && selected !== 'all' && presets.some((preset) => preset.value === selected)) {
			const updated = statisticsDateRangeUrl(page.url.href, selected, '', '');
			if (
				['from', 'to', 'start', 'end'].some(
					(key) => updated.searchParams.get(key) !== page.url.searchParams.get(key)
				)
			) {
				void goto(updated, { replaceState: true });
			}
		}
	});

	function applyRange(value: string) {
		const url = statisticsDateRangeUrl(
			page.url.href,
			value,
			from ? formatDate(from) : '',
			to ? formatDate(to) : ''
		);
		if (value !== 'custom') {
			const fromValue = url.searchParams.get('from');
			const toValue = url.searchParams.get('to');
			from = fromValue ? localDate(fromValue) : undefined;
			to = toValue ? localDate(toValue) : undefined;
		}
		open = false;
		void goto(url);
	}

	function applyCustomRange(event: SubmitEvent) {
		event.preventDefault();
		if (!from || !to || from > to) {
			const input = !from ? fromInput : toInput;
			input?.setCustomValidity(
				!from || !to ? 'Bitte ein Datum auswählen.' : 'Der Beginn muss vor dem Ende liegen.'
			);
			input?.reportValidity();
			return;
		}
		applyRange('custom');
	}

	function closeOnOutsideClick(event: MouseEvent) {
		if (open && event.target instanceof Node && !details.contains(event.target)) open = false;
	}

	function closeOnEscape(event: KeyboardEvent) {
		if (open && event.key === 'Escape' && !event.defaultPrevented) {
			open = false;
			details.querySelector('summary')?.focus();
		}
	}
</script>

<svelte:document onclick={closeOnOutsideClick} onkeydown={closeOnEscape} />

<div class="mb-8 flex justify-center">
	<details bind:this={details} bind:open class="relative">
		<summary
			class="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
		>
			<ClockOutline class="h-4 w-4" />
			<span>{rangeLabel}</span>
			<AngleDownOutline class="h-4 w-4" />
		</summary>
		{#if open}
			<div
				class="absolute left-1/2 z-30 mt-2 grid w-[min(90vw,27rem)] -translate-x-1/2 gap-5 rounded-lg border border-gray-200 bg-white p-4 shadow-xl sm:w-max sm:max-w-[90vw] sm:grid-cols-[14rem_auto] dark:border-gray-700 dark:bg-gray-800"
			>
				<form class="space-y-3" onsubmit={applyCustomRange}>
					<h3 class="font-semibold text-gray-900 dark:text-white">Zeitraum auswählen</h3>
					<div>
						<Label for="statistics-from" class="mb-2">Von</Label>
						<Datepicker
							class={calendarClass}
							inputProps={{ id: 'statistics-from' }}
							bind:value={from}
							bind:elementRef={fromInput}
							availableFrom={earliestDate}
							availableTo={to ?? latestDate}
							locale="de-DE"
							firstDayOfWeek={1}
							placeholder="TT.MM.JJJJ"
							inputmode="text"
							onselect={() => fromInput?.setCustomValidity('')}
							required
						/>
					</div>
					<div>
						<Label for="statistics-to" class="mb-2">Bis</Label>
						<Datepicker
							class={calendarClass}
							inputProps={{ id: 'statistics-to' }}
							bind:value={to}
							bind:elementRef={toInput}
							availableFrom={from ?? earliestDate}
							availableTo={latestDate}
							locale="de-DE"
							firstDayOfWeek={1}
							placeholder="TT.MM.JJJJ"
							inputmode="text"
							onselect={() => toInput?.setCustomValidity('')}
							required
						/>
					</div>
					<Button type="submit" size="sm">Zeitraum anwenden</Button>
				</form>
				<div>
					<h3 class="mb-2 font-semibold text-gray-900 dark:text-white">Schnellauswahl</h3>
					{#each presets as preset}
						<button
							type="button"
							aria-pressed={range === preset.value}
							class="block w-full rounded px-2 py-1.5 text-left text-sm text-secondary-700 hover:bg-gray-100 dark:text-secondary-400 dark:hover:bg-gray-700"
							onclick={() => applyRange(preset.value)}
						>
							{preset.label}
						</button>
					{/each}
				</div>
			</div>
		{/if}
	</details>
</div>
