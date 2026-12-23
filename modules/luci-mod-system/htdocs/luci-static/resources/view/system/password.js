'use strict';
'require view';
'require dom';
'require ui';
'require form';
'require rpc';
'require tools.widgets as widgets';

const username = L.env.authuser;

var formData = {
	password: {
		pw: null,
	}
};

var callSetPassword = rpc.declare({
	object: 'luci',
	method: 'setPassword',
	params: [ 'username', 'password' ],
	expect: { result: false }
});

return view.extend({
	render: function() {
		var m, s, o;

		m = new form.JSONMap(formData, _('Router Password'), _('Changes the administrator password for accessing the device'));
		m.readonly = !L.hasViewPermission() || !username;

		s = m.section(form.NamedSection, 'password', 'password');

		o = s.option(form.DummyValue, 'username', _('Username'));
		o.default = username;

		o = s.option(widgets.Password, 'pw', _('Password'));
		o.submitOnEnter = true;
		o.validate = function(section_id, value) {
			return /^[\x20-\x7e]*$/.test(value) || _('Invalid');
		};

		s.option(widgets.PasswordConfirm, 'confirm', _('Confirmation'));

		return m.render();
	},

	handleSave: function() {
		var map = document.querySelector('.cbi-map');

		// Let blur validation finish before Enter triggers a form redraw.
		map.querySelector('input:focus')?.blur();

		return dom.callClassMethod(map, 'save').then(function() {
			if (!username || !formData.password.pw)
				return;

			return callSetPassword(username, formData.password.pw).then(function(success) {
				if (success)
					ui.addNotification(null, E('p', _('The system password has been successfully changed.')), 'info');
				else
					ui.addNotification(null, E('p', _('Failed to change the system password.')), 'danger');

				formData.password.pw = null;

				dom.callClassMethod(map, 'render');
			});
		});
	},

	handleSaveApply: null,
	handleReset: null
});
