const statusMessage = document.querySelector('#portfolio-status');
const portfolioProfile = document.querySelector('#portfolio-profile');
const portfolioFeedSection = document.querySelector('#portfolio-feed-section');
const portfolioFeed = document.querySelector('#portfolio-feed');
const followButton = document.querySelector('#portfolio-follow');
let currentBarber;

function escapeHtml(value = '') {
	return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

async function request(path, options = {}) {
	const response = await fetch(`/api${path}`, {
		...options,
		headers: { 'Content-Type': 'application/json', ...options.headers }
	});
	const payload = await response.json();
	if (!response.ok) throw new Error(payload.error || 'Could not load this portfolio.');
	return payload;
}

function followedIds() {
	try {
		const ids = JSON.parse(localStorage.getItem('gamcut-following') || '[]');
		return Array.isArray(ids) ? ids.map(Number).filter(Number.isFinite) : [];
	}
	catch { return []; }
}

function setFollowState(following, count) {
	const ids = followedIds().filter((id) => Number(id) !== Number(currentBarber.id));
	if (following) ids.push(Number(currentBarber.id));
	localStorage.setItem('gamcut-following', JSON.stringify(ids));
	followButton.textContent = following ? 'Following' : 'Follow';
	followButton.setAttribute('aria-pressed', String(following));
	document.querySelector('#portfolio-followers').textContent = `${count} ${count === 1 ? 'follower' : 'followers'}`;
}

async function loadPortfolio() {
	const barberId = new URLSearchParams(window.location.search).get('id');
	if (!/^\d+$/.test(barberId || '')) throw new Error('Choose a barber from the GamCut directory to view their portfolio.');
	const { barber, posts, followerCount } = await request(`/barbers/${barberId}/portfolio`);
	currentBarber = barber;
	document.title = `${barber.name}’s portfolio — GamCut`;
	document.querySelector('#portfolio-avatar').src = barber.imageUrl || '/Unknown.jpg';
	document.querySelector('#portfolio-avatar').alt = `${barber.name} profile photo`;
	document.querySelector('#portfolio-name').textContent = barber.name;
	document.querySelector('#portfolio-shop').textContent = barber.shopName || 'Independent barber';
	document.querySelector('#portfolio-location').textContent = `⌖ ${barber.city}`;
	document.querySelector('#portfolio-bio').textContent = barber.bio || 'This barber has not added a bio yet.';
	document.querySelector('#portfolio-specialties').innerHTML = barber.specialties.map((specialty) => `<span>${escapeHtml(specialty)}</span>`).join('');
	document.querySelector('#portfolio-verification').hidden = !barber.contactVerified;
	const phoneDigits = barber.phone.replace(/\D/g, '');
	document.querySelector('#portfolio-contact').href = `https://wa.me/${encodeURIComponent(phoneDigits)}`;
	document.querySelector('#portfolio-contact').textContent = `WhatsApp ${barber.phone}`;
	const bookingLink = document.querySelector('#portfolio-booking');
	if (barber.bookingUrl) {
		bookingLink.href = barber.bookingUrl;
		bookingLink.hidden = false;
	}
	setFollowState(followedIds().includes(Number(barber.id)), followerCount);
	portfolioFeed.innerHTML = posts.length ? posts.map((post) => `
		<article class="portfolio-post">
			<div class="portfolio-post-header"><span class="portfolio-post-mark">${escapeHtml(barber.name.slice(0, 1).toUpperCase())}</span><div><strong>${escapeHtml(barber.name)}</strong><time>${escapeHtml(post.createdAt)}</time></div></div>
			${post.caption ? `<p class="portfolio-caption">${escapeHtml(post.caption)}</p>` : ''}
			<img class="portfolio-post-image" src="${escapeHtml(post.imageUrl)}" alt="Work by ${escapeHtml(barber.name)}" loading="lazy">
		</article>`).join('') : '<div class="empty-state"><span class="empty-icon">✳</span><h3>No work posted yet.</h3><p>Check back soon for this barber’s latest cuts.</p></div>';
	portfolioProfile.hidden = false;
	portfolioFeedSection.hidden = false;
	statusMessage.hidden = true;
}

followButton.addEventListener('click', async () => {
	const following = followButton.getAttribute('aria-pressed') !== 'true';
	followButton.disabled = true;
	statusMessage.hidden = false;
	statusMessage.textContent = following ? 'Following barber…' : 'Updating follow…';
	try {
		let followerKey = localStorage.getItem('gamcut-follower-key');
		if (!followerKey) {
			followerKey = crypto.randomUUID();
			localStorage.setItem('gamcut-follower-key', followerKey);
		}
		const result = await request(`/barbers/${currentBarber.id}/follow`, {
			method: 'POST',
			body: JSON.stringify({ followerKey, following })
		});
		setFollowState(result.following, result.followerCount);
		statusMessage.hidden = true;
	} catch (error) {
		statusMessage.textContent = error.message;
	} finally { followButton.disabled = false; }
});

loadPortfolio().catch((error) => { statusMessage.textContent = error.message; });
