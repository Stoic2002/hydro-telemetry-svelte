<script lang="ts">
	import { DropdownMenu } from 'bits-ui';
	import IconCaretUpDown from '~icons/ph/caret-up-down-light';
	import IconGuide from '~icons/tele/guide';
	import IconLogout from '~icons/ph/sign-out-light';
	import IconUser from '~icons/ph/identification-card-light';

	import type { User } from '$features/auth';

	interface Props {
		user: User;
		collapsed: boolean;
		accountHref: string;
		/** Menutup sidebar mobile setelah berpindah halaman. */
		onNavigate: () => void;
		/** Membuka konfirmasi keluar — keluar tetap lewat `ConfirmDialog`. */
		onLogout: () => void;
	}

	let { user, collapsed, accountHref, onNavigate, onLogout }: Props = $props();

	function getInitials(name: string): string {
		return name
			.split(' ')
			.map((part) => part[0])
			.join('')
			.slice(0, 2)
			.toUpperCase();
	}

	const initials = $derived(getInitials(user.name));
</script>

{#snippet avatar(sizeClass: string)}
	<div
		class={`flex shrink-0 items-center justify-center rounded-full bg-control-active font-sans text-xs leading-none font-semibold text-text-strong ${sizeClass}`}
		aria-hidden="true"
	>
		{initials}
	</div>
{/snippet}

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		aria-label={`Menu akun ${user.name}`}
		title={collapsed ? user.name : undefined}
		class={`flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors outline-none hover:bg-control-hover focus-visible:ring-2 focus-visible:ring-brand-primary-strong/40 data-[state=open]:bg-control-hover ${
			collapsed ? 'justify-center' : 'w-full'
		}`}
	>
		{@render avatar('size-8')}
		{#if !collapsed}
			<div class="flex min-w-0 flex-1 flex-col">
				<span class="truncate font-sans text-compact font-medium text-text-primary">
					{user.name}
				</span>
				<span class="truncate font-sans text-2xs text-text-muted">{user.role}</span>
			</div>
			<IconCaretUpDown class="size-4.5 shrink-0 text-text-muted" aria-hidden="true" />
		{/if}
	</DropdownMenu.Trigger>

	<DropdownMenu.Portal>
		<!--
			Pemicunya di dasar sidebar, jadi menu membuka ke atas; saat sidebar
			ciut ke rail 72px, ke kanan supaya tidak terpotong tepi layar.
		-->
		<DropdownMenu.Content
			side={collapsed ? 'right' : 'top'}
			align={collapsed ? 'end' : 'start'}
			sideOffset={8}
			class="menu z-200 w-60"
		>
			<div class="flex items-center gap-2.5 px-3 py-2.5">
				{@render avatar('size-8')}
				<div class="flex min-w-0 flex-col">
					<span class="truncate text-sm font-medium text-text-primary">{user.name}</span>
					<span class="truncate text-xs text-text-muted">
						{user.email || user.username} · {user.role}
					</span>
				</div>
			</div>

			<DropdownMenu.Separator class="my-1 h-px bg-border-subtle" />

			<DropdownMenu.Item onSelect={onNavigate}>
				{#snippet child({ props })}
					<a {...props} href={accountHref} class="menu-item">
						<IconUser class="size-4.5 shrink-0 text-text-muted" aria-hidden="true" />
						Profil Saya
					</a>
				{/snippet}
			</DropdownMenu.Item>

			<DropdownMenu.Item onSelect={onNavigate}>
				{#snippet child({ props })}
					<a {...props} href="/dashboard/panduan" class="menu-item">
						<IconGuide class="size-4.5 shrink-0 text-text-muted" aria-hidden="true" />
						Panduan
					</a>
				{/snippet}
			</DropdownMenu.Item>

			<DropdownMenu.Separator class="my-1 h-px bg-border-subtle" />

			<DropdownMenu.Item
				onSelect={onLogout}
				class="menu-item text-status-danger-strong data-highlighted:bg-status-danger-soft data-highlighted:text-status-danger-strong"
			>
				<IconLogout class="size-4.5 shrink-0" aria-hidden="true" />
				Keluar
			</DropdownMenu.Item>
		</DropdownMenu.Content>
	</DropdownMenu.Portal>
</DropdownMenu.Root>
