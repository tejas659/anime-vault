const apiBase = '/api/anime';

const titleEl = document.getElementById('title');
const watchedEl = document.getElementById('episodesWatched');
const totalEl = document.getElementById('totalEpisodes');
const statusEl = document.getElementById('status');
const ratingEl = document.getElementById('rating');
const coverEl = document.getElementById('cover');
const addBtn = document.getElementById('addBtn');
const cardsEl = document.getElementById('cards');
const emptyStateEl = document.getElementById('emptyState');
const addForm = document.getElementById('addForm');

// Toast Notification System
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  const icons = {
    success: 'ph-check-circle',
    error: 'ph-x-circle',
    info: 'ph-info'
  };
  const colors = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    info: 'bg-blue-500'
  };
  
  toast.className = `${colors[type]} text-white px-6 py-4 rounded-lg shadow-2xl flex items-center gap-3 min-w-[300px] transform translate-x-full transition-all duration-300 animate-slide-in`;
  toast.innerHTML = `
    <i class="ph ${icons[type]} text-2xl"></i>
    <span class="flex-1 font-semibold">${message}</span>
    <button class="toast-close text-white/80 hover:text-white">
      <i class="ph ph-x"></i>
    </button>
  `;
  
  const container = document.getElementById('toastContainer');
  container.appendChild(toast);
  
  // Animate in
  setTimeout(() => toast.classList.remove('translate-x-full'), 10);
  
  // Close button
  toast.querySelector('.toast-close').addEventListener('click', () => removeToast(toast));
  
  // Auto remove after 4 seconds
  setTimeout(() => removeToast(toast), 4000);
}

function removeToast(toast) {
  toast.classList.add('translate-x-full');
  setTimeout(() => toast.remove(), 300);
}

async function fetchAnime(filter = '', q = '', sort = '') {
  try {
    const params = new URLSearchParams();
    if (filter) params.set('status', filter);
    if (q) params.set('q', q);
    if (sort) params.set('sort', sort);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${apiBase}${qs}`);
    if (!res.ok) {
      throw new Error(`Failed to fetch: ${res.statusText}`);
    }
    return res.json();
  } catch (err) {
    console.error('Error fetching anime:', err);
    return [];
  }
}

function createCard(anime) {
  const col = document.createElement('div');
  col.className = 'col netflix-card group';
  const progress = anime.totalEpisodes > 0 ? (anime.episodesWatched / anime.totalEpisodes) * 100 : 0;
  const statusColors = {
    'Watching': 'bg-blue-500',
    'Completed': 'bg-green-500',
    'Plan to Watch': 'bg-yellow-500'
  };
  const statusIcons = {
    'Watching': 'ph-play-circle',
    'Completed': 'ph-check-circle',
    'Plan to Watch': 'ph-clock'
  };
  
  col.innerHTML = `
    <div class="poster shadow-lg relative overflow-hidden">
      ${anime.cover ? `<img src="${anime.cover}" alt="${anime.title}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=\\'w-full h-full flex items-center justify-center text-gray-500 bg-gray-800\\'><i class=\\'ph ph-image text-4xl\\'></i></div>'">` : `<div class="w-full h-full flex items-center justify-center text-gray-500 bg-gradient-to-br from-gray-800 to-gray-900"><i class="ph ph-image text-4xl"></i></div>`}
      <div class="overlay"></div>
      <div class="meta">
        <div class="title">${anime.title}</div>
        <div class="sub flex items-center gap-2 flex-wrap">
          <span class="flex items-center gap-1">
            <i class="ph ${statusIcons[anime.status]}"></i>
            ${anime.status}
          </span>
          <span class="text-gray-300">•</span>
          <span>Ep ${anime.episodesWatched}/${anime.totalEpisodes}</span>
          ${anime.rating ? `<span class="text-gray-300">•</span><span class="flex items-center gap-1 text-yellow-400"><i class="ph ph-star-fill"></i> ${anime.rating}</span>` : ''}
        </div>
        <div class="progress-bar mt-2">
          <div class="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
            <div class="h-full ${statusColors[anime.status]} transition-all duration-500" style="width: ${progress}%"></div>
          </div>
          <div class="text-xs text-gray-400 mt-1">${Math.round(progress)}% Complete</div>
        </div>
      </div>
      <div class="card-actions absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex gap-2">
        <button class="edit-btn p-2 rounded-lg bg-black/70 backdrop-blur-sm text-white hover:bg-yellow-500 hover:text-black transition-all" data-action="edit" title="Edit">
          <i class="ph ph-pencil text-lg"></i>
        </button>
        <button class="delete-btn p-2 rounded-lg bg-black/70 backdrop-blur-sm text-white hover:bg-red-500 transition-all" data-action="delete" title="Delete">
          <i class="ph ph-trash text-lg"></i>
        </button>
      </div>
    </div>`;

  col.querySelector('.delete-btn').addEventListener('click', async () => {
    if (!confirm(`Are you sure you want to delete "${anime.title}"?`)) return;
    col.classList.add('fade-out');
    setTimeout(async () => {
      try {
        const res = await fetch(`${apiBase}/${anime._id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete');
        showToast(`"${anime.title}" deleted successfully`, 'success');
        load();
      } catch (err) {
        console.error('Error deleting anime:', err);
        showToast('Failed to delete anime. Please try again.', 'error');
        col.classList.remove('fade-out');
      }
    }, 350);
  });

  col.querySelector('.edit-btn').addEventListener('click', () => openInlineEdit(col, anime));

  return col;
}

function openInlineEdit(container, anime) {
  // Remove any existing edit form
  const existingForm = container.querySelector('.edit-form');
  if (existingForm) existingForm.remove();
  
  const form = document.createElement('div');
  form.className = 'edit-form p-6 border-2 border-yellow-500/50 rounded-xl mt-4 bg-black/50 backdrop-blur-md shadow-2xl max-h-[85vh] overflow-y-auto animate-slide-down';
  form.innerHTML = `
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-xl font-bold text-yellow-400 flex items-center gap-2">
        <i class="ph ph-pencil"></i> Edit "${anime.title}"
      </h3>
      <button class="close-edit-btn p-2 rounded-lg hover:bg-gray-700 transition-colors" title="Close">
        <i class="ph ph-x text-xl"></i>
      </button>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="flex flex-col gap-2">
        <label for="e_title" class="font-semibold text-sm text-gray-300">Title *</label>
        <input class="rounded-lg px-4 py-3 bg-gray-900/50 border border-yellow-500/30 text-white focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/50 outline-none transition-all" id="e_title" value="${anime.title}" required/>
      </div>
      <div class="flex flex-col gap-2">
        <label for="e_cover" class="font-semibold text-sm text-gray-300">Cover URL</label>
        <input class="rounded-lg px-4 py-3 bg-gray-900/50 border border-yellow-500/30 text-white focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/50 outline-none transition-all" id="e_cover" placeholder="https://..." value="${anime.cover ?? ''}"/>
      </div>
      <div class="flex flex-col gap-2">
        <label for="e_w" class="font-semibold text-sm text-gray-300">Episodes Watched</label>
        <input type="number" min="0" class="rounded-lg px-4 py-3 bg-gray-900/50 border border-yellow-500/30 text-white focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/50 outline-none transition-all" id="e_w" value="${anime.episodesWatched}"/>
      </div>
      <div class="flex flex-col gap-2">
        <label for="e_t" class="font-semibold text-sm text-gray-300">Total Episodes</label>
        <input type="number" min="0" class="rounded-lg px-4 py-3 bg-gray-900/50 border border-yellow-500/30 text-white focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/50 outline-none transition-all" id="e_t" value="${anime.totalEpisodes}"/>
      </div>
      <div class="flex flex-col gap-2">
        <label for="e_s" class="font-semibold text-sm text-gray-300">Status</label>
        <select class="rounded-lg px-4 py-3 bg-gray-900/50 border border-yellow-500/30 text-white focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/50 outline-none transition-all" id="e_s">
          <option value="Watching" ${anime.status==='Watching'?'selected':''}>Watching</option>
          <option value="Completed" ${anime.status==='Completed'?'selected':''}>Completed</option>
          <option value="Plan to Watch" ${anime.status==='Plan to Watch'?'selected':''}>Plan to Watch</option>
        </select>
      </div>
      <div class="flex flex-col gap-2">
        <label for="e_r" class="font-semibold text-sm text-gray-300">Rating (1-10)</label>
        <input type="number" min="1" max="10" class="rounded-lg px-4 py-3 bg-gray-900/50 border border-yellow-500/30 text-white focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/50 outline-none transition-all" id="e_r" value="${anime.rating ?? ''}"/>
      </div>
    </div>
    <div class="flex gap-4 mt-6 justify-end">
      <button class="cancel-btn rounded-lg px-6 py-3 font-bold bg-gray-700 hover:bg-gray-600 text-white shadow-lg hover:scale-105 transition-all flex items-center gap-2" id="cancel">
        <i class="ph ph-x"></i> Cancel
      </button>
      <button class="save-btn rounded-lg px-6 py-3 font-bold bg-gradient-to-r from-yellow-500 to-yellow-600 text-gray-900 shadow-lg hover:scale-105 transition-all flex items-center gap-2" id="save">
        <i class="ph ph-check"></i> Save Changes
      </button>
    </div>`;

  container.appendChild(form);
  
  // Scroll to form
  form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  form.querySelector('#cancel, .close-edit-btn').addEventListener('click', () => {
    form.classList.add('animate-slide-up');
    setTimeout(() => form.remove(), 300);
  });
  form.querySelector('#save').addEventListener('click', async () => {
    const payload = {
      title: form.querySelector('#e_title').value.trim(),
      cover: form.querySelector('#e_cover').value.trim() || undefined,
      episodesWatched: Number(form.querySelector('#e_w').value),
      totalEpisodes: Number(form.querySelector('#e_t').value),
      status: form.querySelector('#e_s').value,
      rating: form.querySelector('#e_r').value ? Number(form.querySelector('#e_r').value) : undefined,
    };
    if (payload.cover && !/^https?:\/\//i.test(payload.cover)) { alert('Cover must be a valid URL'); return; }
    try {
      const res = await fetch(`${apiBase}/${anime._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Failed to update');
      }
      showToast(`"${anime.title}" updated successfully!`, 'success');
      form.classList.add('animate-slide-up');
      setTimeout(() => form.remove(), 300);
      load();
    } catch (err) {
      console.error('Error updating anime:', err);
      showToast(err.message || 'Failed to update anime. Please try again.', 'error');
    }
  });
}

async function addAnime() {
  const payload = {
    title: titleEl.value.trim(),
    cover: coverEl?.value?.trim() || undefined,
    episodesWatched: Number(watchedEl.value || 0),
    totalEpisodes: Number(totalEl.value || 0),
    status: statusEl.value,
    rating: ratingEl.value ? Number(ratingEl.value) : undefined,
  };
  // Clear previous errors
  document.querySelectorAll('.error-message').forEach(el => {
    el.classList.add('hidden');
    el.textContent = '';
  });
  document.querySelectorAll('input, select').forEach(el => {
    el.classList.remove('border-red-500', 'ring-2', 'ring-red-500');
  });
  
  const errors = [];
  if (!payload.title) {
    errors.push({ field: titleEl, message: 'Title is required' });
  }
  if (payload.cover && !/^https?:\/\//i.test(payload.cover)) {
    errors.push({ field: coverEl, message: 'Cover must be a valid URL' });
  }
  if (payload.episodesWatched < 0) {
    errors.push({ field: watchedEl, message: 'Episodes watched cannot be negative' });
  }
  if (payload.totalEpisodes < 0) {
    errors.push({ field: totalEl, message: 'Total episodes cannot be negative' });
  }
  if (payload.episodesWatched > payload.totalEpisodes) {
    errors.push({ field: watchedEl, message: 'Watched cannot exceed total' });
    errors.push({ field: totalEl, message: 'Total must be greater than watched' });
  }
  if (payload.rating !== undefined && (payload.rating < 1 || payload.rating > 10)) {
    errors.push({ field: ratingEl, message: 'Rating must be between 1 and 10' });
  }
  
  if (errors.length) {
    errors.forEach(({ field, message }) => {
      if (field) {
        field.classList.add('border-red-500', 'ring-2', 'ring-red-500');
        const errorMsg = field.parentElement.querySelector('.error-message');
        if (errorMsg) {
          errorMsg.textContent = message;
          errorMsg.classList.remove('hidden');
        }
      }
    });
    showToast('Please fix the errors in the form', 'error');
    return;
  }
  try {
    const res = await fetch(apiBase, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.message || 'Failed to add anime');
    }
    showToast(`"${payload.title}" added successfully!`, 'success');
    titleEl.value = '';
    if (coverEl) coverEl.value = '';
    watchedEl.value = '';
    totalEl.value = '';
    ratingEl.value = '';
    statusEl.value = 'Watching';
    // Clear error states
    document.querySelectorAll('.error-message').forEach(el => {
      el.classList.add('hidden');
      el.textContent = '';
    });
    document.querySelectorAll('input, select').forEach(el => {
      el.classList.remove('border-red-500', 'ring-2', 'ring-red-500');
    });
    load();
  } catch (err) {
    console.error('Error adding anime:', err);
    showToast(err.message || 'Failed to add anime. Please try again.', 'error');
  }
}

async function load(filter = '') {
  renderSkeletons();
  const search = document.getElementById('search')?.value?.trim() || '';
  const sort = document.getElementById('sort')?.value || '';
  const list = await fetchAnime(filter, search, sort);
  cardsEl.innerHTML = '';
  
  if (list.length === 0) {
    emptyStateEl.classList.remove('hidden');
    emptyStateEl.classList.add('fade-in');
  } else {
    emptyStateEl.classList.add('hidden');
    list.forEach((anime, index) => {
      const el = createCard(anime);
      el.classList.add('fade-in');
      el.style.animationDelay = `${index * 50}ms`;
      cardsEl.appendChild(el);
    });
  }
}

function renderSkeletons(count = 6) {
  cardsEl.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const col = document.createElement('div');
    col.className = 'col netflix-card skeleton-card';
    col.innerHTML = `
      <div class="card anime-card h-100 animate-pulse" aria-hidden="true" style="background:var(--anime-dark);border-radius:16px;box-shadow:0 2px 24px #000a;">
        <div class="card-body p-6">
          <div class="placeholder-wave">
            <div style="height:24px; width:60%; background:rgba(255,255,255,.08); border-radius:8px; margin-bottom:12px;"></div>
            <div style="height:16px; width:80%; background:rgba(255,255,255,.06); border-radius:8px; margin-bottom:12px;"></div>
            <div style="height:16px; width:40%; background:rgba(255,255,255,.06); border-radius:8px; margin-bottom:24px;"></div>
            <div style="height:12px; width:100%; background:rgba(255,255,255,.08); border-radius:8px;"></div>
          </div>
        </div>
      </div>`;
    cardsEl.appendChild(col);
  }
}

addForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  addAnime();
});

document.querySelectorAll('.filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => load(btn.dataset.filter || ''));
});


document.getElementById('search')?.addEventListener('input', () => load());
document.getElementById('sort')?.addEventListener('change', () => load());
document.getElementById('statusFilter')?.addEventListener('change', (e) => {
  load(e.target.value);
});

// theme persistence
try {
  const saved = localStorage.getItem('theme');
  if (saved === 'light') {
    document.documentElement.classList.remove('dark');
    document.body.classList.add('bg-gray-50','text-gray-900');
  }
  document.getElementById('themeToggle')?.addEventListener('click', () => {
    const isDark = document.documentElement.classList.toggle('dark');
    document.body.classList.toggle('bg-gray-50');
    document.body.classList.toggle('text-gray-900');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  });
} catch {}

load();

// Animation for fade-out
const style = document.createElement('style');
style.innerHTML = `.fade-out { opacity: 0; transform: scale(0.95); transition: opacity 0.35s, transform 0.35s; }`;
document.head.appendChild(style);


