const loginForm = document.querySelector('#admin-login');
const tokenInput = document.querySelector('#admin-token');
const feedback = document.querySelector('#review-feedback');
const pendingSection = document.querySelector('#pending-section');
const pendingList = document.querySelector('#pending-list');
const allBarbersSection = document.querySelector('#all-barbers-section');
const allBarbersList = document.querySelector('#all-barbers-list');
const pendingDonationsSection = document.querySelector('#pending-donations-section');
const pendingDonationsList = document.querySelector('#pending-donations-list');
const feedbackSection = document.querySelector('#feedback-section');
const developerFeedbackList = document.querySelector('#developer-feedback-list');
const logoutButton = document.querySelector('#review-logout');
let adminToken = '';

function escapeHtml(value = '') {
	return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

async function adminRequest(path, options = {}) {
	const response = await fetch(`/api/admin${path}`, {
		...options,
		headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json', ...options.headers }
	});
	const payload = await response.json();
	if (!response.ok) throw new Error(payload.error || 'Could not complete the admin request.');
	return payload;
}

function renderPendingBarbers(barbers) {
	pendingList.innerHTML = barbers.length ? barbers.map((barber) => `
		<article class="pending-profile" data-profile-id="${barber.id}">
			${barber.imageUrl ? `<img class="pending-photo" src="${escapeHtml(barber.imageUrl)}" alt="${escapeHtml(barber.name)}'s profile photo">` : '<div class="pending-photo pending-photo-empty" aria-hidden="true">No photo</div>'}
			<div class="pending-profile-content">
				<div class="pending-profile-top"><div><h3>${escapeHtml(barber.name)}</h3><p class="pending-shop">${escapeHtml(barber.shopName || 'Independent barber')}</p></div></div>
				<p class="pending-location">${escapeHtml(barber.city)}</p>
				${barber.accountEmail ? `<p class="pending-phone">Account email: ${escapeHtml(barber.accountEmail)}</p>` : ''}
				<p class="pending-phone"><a href="tel:${escapeHtml(barber.phone)}">${escapeHtml(barber.phone)}</a> · <a href="https://wa.me/${escapeHtml(barber.phone.replace(/\D/g, ''))}" target="_blank" rel="noopener noreferrer">WhatsApp</a></p>
				<p class="pending-specialties">${(barber.specialties || []).map(escapeHtml).join(' · ')}</p>
				${barber.bio ? `<p class="pending-bio">${escapeHtml(barber.bio)}</p>` : ''}
				<p class="pending-date">Submitted ${escapeHtml(barber.createdAt)}</p>
				<div class="pending-actions">
					<button class="button ${barber.contactVerified ? 'button-dark' : 'button-orange'}" type="button" data-verify-pending="${!barber.contactVerified}">${barber.contactVerified ? 'Undo contact check' : 'Mark phone checked'}</button>
					<button class="button button-orange" type="button" data-decision="approved"${barber.contactVerified ? '' : ' disabled'}>Approve profile</button>
					<button class="button button-dark" type="button" data-decision="rejected">Reject</button>
				</div>
			</div>
		</article>`).join('') : '<p class="pending-empty">No profiles are waiting for review.</p>';
}

function renderAllBarbers(barbers) {
	allBarbersList.innerHTML = barbers.length ? barbers.map((barber) => `
		<article class="admin-profile" data-admin-profile-id="${barber.id}">
			<div class="admin-profile-details">
				<h3>${escapeHtml(barber.name)} · ${escapeHtml(barber.shopName || 'Independent barber')}</h3>
				<p>${escapeHtml(barber.city)} · <a href="tel:${escapeHtml(barber.phone)}">${escapeHtml(barber.phone)}</a>${barber.accountEmail ? ` · ${escapeHtml(barber.accountEmail)}` : ''}</p>
				<p>Status: ${escapeHtml(barber.status)} · Submitted ${escapeHtml(barber.createdAt)}</p>
			</div>
			<div class="admin-profile-actions">
				${barber.status === 'approved' ? `<a class="button button-dark" href="portfolio.html?id=${encodeURIComponent(barber.id)}" target="_blank" rel="noopener noreferrer">Open portfolio ↗</a>` : ''}
				${barber.status === 'approved' ? `<button class="button ${barber.contactVerified ? 'button-dark' : 'button-orange'}" type="button" data-toggle-verified="${!barber.contactVerified}">${barber.contactVerified ? 'Remove contact check' : 'Mark contact checked'}</button>` : ''}
				${barber.contactVerified ? '<span class="admin-verified">Contact checked</span>' : ''}
				<button class="button button-dark" type="button" data-delete-barber>Delete profile</button>
			</div>
		</article>`).join('') : '<p class="pending-empty">No barber profiles have been submitted.</p>';
}

function renderDonations(donations) {
	pendingDonationsList.innerHTML = donations.length ? donations.map((donation) => `
		<article class="pending-donation" data-donation-id="${donation.id}">
			<div><p class="pending-shop">${escapeHtml(donation.name)}</p><p class="pending-amount">D${Number(donation.amount).toFixed(0)} · Wave transfer</p><p class="pending-specialties">Tracking: ${escapeHtml(donation.trackingReference)}</p><p class="pending-specialties">Wave transaction: <strong>${escapeHtml(donation.transactionReference)}</strong></p><p class="pending-date">Submitted ${escapeHtml(donation.createdAt)}</p></div>
			<div class="pending-actions"><button class="button button-orange" type="button" data-donation-decision="paid">Confirm received</button><button class="button button-dark" type="button" data-donation-decision="rejected">Reject</button></div>
		</article>`).join('') : '<p class="pending-empty">No Wave transfers are waiting for confirmation.</p>';
}

function renderFeedback(submissions) {
	developerFeedbackList.innerHTML = submissions.length ? submissions.map((submission) => `
		<article class="developer-feedback-card" data-feedback-id="${submission.id}">
			<div class="developer-feedback-heading"><div><h3>${escapeHtml(submission.name || 'Anonymous')}</h3><p class="pending-date">${escapeHtml(submission.createdAt)} · ${submission.status === 'new' ? 'New' : 'Reviewed'}</p></div>${submission.email ? `<a href="mailto:${escapeHtml(submission.email)}">${escapeHtml(submission.email)}</a>` : ''}</div>
			<p class="developer-feedback-message">${escapeHtml(submission.message)}</p>
			<div class="pending-actions"><button class="button ${submission.status === 'new' ? 'button-orange' : 'button-dark'}" type="button" data-feedback-status="${submission.status === 'new' ? 'reviewed' : 'new'}">${submission.status === 'new' ? 'Mark as reviewed' : 'Reopen'}</button></div>
		</article>`).join('') : '<p class="pending-empty">No developer feedback has been submitted.</p>';
}

async function loadPending() {
	feedback.textContent = 'Loading GamCut review data…';
	try {
		const [{ barbers: pending }, { barbers }, { donations }, { submissions }] = await Promise.all([
			adminRequest('/barbers/pending'),
			adminRequest('/barbers'),
			adminRequest('/donations/pending'),
			adminRequest('/feedback')
		]);
		renderPendingBarbers(pending);
		renderAllBarbers(barbers);
		renderDonations(donations);
		renderFeedback(submissions);
		pendingSection.hidden = false;
		allBarbersSection.hidden = false;
		pendingDonationsSection.hidden = false;
		feedbackSection.hidden = false;
		logoutButton.hidden = false;
		loginForm.hidden = true;
		feedback.textContent = `${pending.length} pending barber profile${pending.length === 1 ? '' : 's'}, ${barbers.length} total profile${barbers.length === 1 ? '' : 's'}, ${donations.length} Wave transfer${donations.length === 1 ? '' : 's'}, and ${submissions.filter((item) => item.status === 'new').length} new feedback submission${submissions.filter((item) => item.status === 'new').length === 1 ? '' : 's'}.`;
	} catch (error) {
		feedback.textContent = error.message;
		if (/authorization|required|configured/i.test(error.message)) lockReview();
	}
}

function lockReview() {
	adminToken = '';
	tokenInput.value = '';
	loginForm.hidden = false;
	pendingSection.hidden = true;
	allBarbersSection.hidden = true;
	pendingDonationsSection.hidden = true;
	feedbackSection.hidden = true;
	logoutButton.hidden = true;
	pendingList.replaceChildren();
	allBarbersList.replaceChildren();
	pendingDonationsList.replaceChildren();
	developerFeedbackList.replaceChildren();
}

loginForm.addEventListener('submit', async (event) => {
	event.preventDefault();
	adminToken = tokenInput.value;
	await loadPending();
	if (!pendingSection.hidden) tokenInput.value = '';
});

document.querySelector('#refresh-pending').addEventListener('click', loadPending);
logoutButton.addEventListener('click', () => {
	lockReview();
	feedback.textContent = 'Review page locked.';
});

pendingList.addEventListener('click', async (event) => {
	const verifyButton = event.target.closest('[data-verify-pending]');
	if (verifyButton) {
		verifyButton.disabled = true;
		feedback.textContent = 'Updating contact-check status…';
		try {
			const profileId = verifyButton.closest('[data-profile-id]').dataset.profileId;
			await adminRequest(`/barbers/${profileId}/verification`, {
				method: 'POST',
				body: JSON.stringify({ contactVerified: verifyButton.dataset.verifyPending === 'true' })
			});
			await loadPending();
		} catch (error) { feedback.textContent = error.message; verifyButton.disabled = false; }
		return;
	}
	const button = event.target.closest('[data-decision]');
	if (!button) return;
	button.disabled = true;
	feedback.textContent = button.dataset.decision === 'approved' ? 'Approving profile…' : 'Rejecting profile…';
	try {
		await adminRequest(`/barbers/${button.closest('[data-profile-id]').dataset.profileId}/decision`, {
			method: 'POST',
			body: JSON.stringify({ status: button.dataset.decision })
		});
		await loadPending();
	} catch (error) { feedback.textContent = error.message; button.disabled = false; }
});

allBarbersList.addEventListener('click', async (event) => {
	const verifiedButton = event.target.closest('[data-toggle-verified]');
	if (verifiedButton) {
		verifiedButton.disabled = true;
		feedback.textContent = 'Updating contact-check status…';
		try {
			const profileId = verifiedButton.closest('[data-admin-profile-id]').dataset.adminProfileId;
			await adminRequest(`/barbers/${profileId}/verification`, {
				method: 'POST',
				body: JSON.stringify({ contactVerified: verifiedButton.dataset.toggleVerified === 'true' })
			});
			await loadPending();
		} catch (error) { feedback.textContent = error.message; verifiedButton.disabled = false; }
		return;
	}
	const deleteButton = event.target.closest('[data-delete-barber]');
	if (!deleteButton) return;
	const profile = deleteButton.closest('[data-admin-profile-id]');
	const name = profile.querySelector('h3').textContent;
	if (!window.confirm(`Permanently delete ${name} and its reviews, followers, and portfolio photos?`)) return;
	deleteButton.disabled = true;
	feedback.textContent = 'Deleting barber profile…';
	try {
		await adminRequest(`/barbers/${profile.dataset.adminProfileId}`, { method: 'DELETE' });
		await loadPending();
	} catch (error) { feedback.textContent = error.message; deleteButton.disabled = false; }
});

pendingDonationsList.addEventListener('click', async (event) => {
	const button = event.target.closest('[data-donation-decision]');
	if (!button) return;
	button.disabled = true;
	feedback.textContent = button.dataset.donationDecision === 'paid' ? 'Confirming Wave receipt…' : 'Rejecting Wave claim…';
	try {
		await adminRequest(`/donations/${button.closest('[data-donation-id]').dataset.donationId}/decision`, {
			method: 'POST',
			body: JSON.stringify({ status: button.dataset.donationDecision })
		});
		await loadPending();
	} catch (error) { feedback.textContent = error.message; button.disabled = false; }
});

developerFeedbackList.addEventListener('click', async (event) => {
	const button = event.target.closest('[data-feedback-status]');
	if (!button) return;
	button.disabled = true;
	feedback.textContent = button.dataset.feedbackStatus === 'reviewed' ? 'Marking feedback as reviewed…' : 'Reopening feedback…';
	try {
		await adminRequest(`/feedback/${button.closest('[data-feedback-id]').dataset.feedbackId}/decision`, {
			method: 'POST',
			body: JSON.stringify({ status: button.dataset.feedbackStatus })
		});
		await loadPending();
	} catch (error) { feedback.textContent = error.message; button.disabled = false; }
});
