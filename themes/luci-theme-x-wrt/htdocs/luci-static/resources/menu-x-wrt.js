'use strict';
'require baseclass';
'require ui';

return baseclass.extend({
	__init__() {
		const password = document.querySelector('#maincontent > form input[name="luci_password"]');
		if (password) {
			this.setupLogin(password);
			return;
		}

		ui.menu.load().then((tree) => this.render(tree));
	},

	setupLogin(password) {
		for (const input of password.form.querySelectorAll('input[name="luci_username"], input[name="luci_password"]')) {
			const label = input.closest('.cbi-value')?.querySelector('label');
			input.id ||= input.name;
			input.autocomplete = input === password ? 'current-password' : 'username';
			if (label)
				label.htmlFor = input.id;
		}

		const setVisible = (visible) => {
			password.type = visible ? 'text' : 'password';
			reveal.textContent = visible ? _('Hide') : _('Show');
			reveal.setAttribute('aria-pressed', visible);
		};

		const reveal = E('button', {
			'type': 'button',
			'class': 'login-reveal',
			'aria-label': _('Reveal/hide password'),
			'aria-controls': password.id,
			'aria-pressed': 'false',
			'click': () => setVisible(password.type === 'password')
		}, [ _('Show') ]);
		password.after(reveal);
		password.form.addEventListener('submit', () => setVisible(false));
	},

	render(tree) {
		let node = tree;
		let url = '';

		this.renderModeMenu(node);

		if (L.env.dispatchpath.length >= 3) {
			for (var i = 0; i < 3 && node; i++) {
				node = node.children[L.env.dispatchpath[i]];
				url = url + (url ? '/' : '') + L.env.dispatchpath[i];
			}

			if (node)
				this.renderTabMenu(node, url);
		}

		const bar = document.querySelector('#mainmenu');
		const toggle = document.querySelector('#navigation');
		if (!bar.firstElementChild || !toggle)
			return;

		const setOpen = (open) => {
			bar.classList.toggle('active', open);
			toggle.setAttribute('aria-expanded', open);
		};

		toggle.addEventListener('click', () => setOpen(!bar.classList.contains('active')));
		document.addEventListener('click', (ev) => {
			if (bar.classList.contains('active') && !bar.contains(ev.target) && !toggle.contains(ev.target))
				setOpen(false);
		});
		document.addEventListener('keydown', (ev) => {
			if (ev.key === 'Escape' && bar.classList.contains('active') && toggle.offsetWidth) {
				setOpen(false);
				toggle.focus();
			}
		});
	},

	handleMenuExpand(ev) {
		ev.preventDefault();
		const link = ev.currentTarget;
		const item = link.parentNode;
		const open = !item.classList.contains('active');

		for (const sibling of item.parentNode.querySelectorAll(':scope > li.active > a[aria-expanded]')) {
			sibling.parentNode.classList.remove('active');
			sibling.setAttribute('aria-expanded', 'false');
		}

		item.classList.toggle('active', open);
		link.setAttribute('aria-expanded', open);
	},

	renderMainMenu(tree, url, level = 1) {
		const children = ui.menu.getChildren(tree);
		if (!children.length)
			return null;

		const ul = E('ul', { 'class': 'mainmenu l%d'.format(level) });
		const path = L.env.dispatchpath;

		for (const child of children) {
			const isActive = path[level] === child.name && (level === 1 || path[1] === tree.name);
			const submenu = level === 1 ? this.renderMainMenu(child, url + '/' + child.name, 2) : null;
			const activeClass = 'mainmenu-item-%s%s'.format(child.name, isActive ? ' selected active' : '');

			ul.appendChild(E('li', { 'class': activeClass }, [
				E('a', {
					'href': L.url(url, child.name),
					'click': submenu ? this.handleMenuExpand : null,
					'aria-expanded': submenu ? isActive : null
				}, [ _(child.title) ]),
				submenu
			]));
		}

		if (level === 1)
			document.querySelector('#mainmenu').appendChild(E('div', [ ul ]));

		return ul;
	},

	renderModeMenu(tree) {
		const menu = document.querySelector('#modemenu');
		const children = ui.menu.getChildren(tree);

		children.forEach((child, index) => {
			const isActive = L.env.requestpath.length
				? child.name === L.env.requestpath[0]
				: index === 0;

			if (index > 0)
				menu.appendChild(E([], ['\u00a0|\u00a0']));

			menu.appendChild(E('div', { 'class': isActive ? 'active' : '' }, [
				E('a', { href: L.url(child.name) }, [
					_(child.title)
				])
			]));

			if (isActive)
				this.renderMainMenu(child, child.name);
		});

		if (menu.children.length > 1)
			menu.style.display = '';
	},

	renderTabMenu(tree, url, level) {
		const container = document.querySelector('#tabmenu');
		const l = (level || 0) + 1;
		const ul = E('ul', { 'class': 'cbi-tabmenu' });
		const children = ui.menu.getChildren(tree);
		let activeNode = null;

		if (children.length == 0)
			return E([]);

		children.forEach(child => {
			const isActive = (L.env.dispatchpath[l + 2] == child.name);
			const activeClass = isActive ? ' cbi-tab' : '';
			const className = 'tabmenu-item-%s %s'.format(child.name, activeClass);

			ul.appendChild(E('li', { 'class': className }, [
				E('a', { 'href': L.url(url, child.name) }, [
					_(child.title)
				])
			]));

			if (isActive)
				activeNode = child;
		});

		container.appendChild(ul);
		container.style.display = '';

		if (activeNode)
			container.appendChild(this.renderTabMenu(activeNode, url + '/' + activeNode.name, l));

		return ul;
	}
});
