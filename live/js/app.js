/* =========================================================
   App entry — decides which screen to show
   ========================================================= */

const App = {
  route() {
    ['auth-view', 'admin-view', 'employee-view', 'owner-view'].forEach((id) => {
      const view = document.getElementById(id);
      view.hidden = true;
      // Empty the dashboard screens so a hidden one can't clash with the visible one's form ids.
      if (id !== 'auth-view') view.innerHTML = '';
    });
    Owner.editingTeamId = '';
    UI.closeModal();
    window.scrollTo(0, 0);

    const user = Auth.current();
    if (!user) {
      document.getElementById('auth-view').hidden = false;
      return;
    }
    if (user.role === 'admin') Admin.mount(user);
    else if (user.role === 'owner') Owner.mount(user);
    else Employee.mount(user);
  },

  /** Re-draws the open screen with the latest data (after a reload from Supabase). */
  refresh() {
    const user = Auth.current();
    if (!user) { App.route(); return; }
    const screen = user.role === 'admin' ? Admin : user.role === 'owner' ? Owner : Employee;
    if (!screen.user || screen.user.id !== user.id) { App.route(); return; }
    screen.user = user;
    screen.render();
  },

  async updateProfilePhoto(file) {
    const user = Auth.current();
    if (!user) {
      UI.toast('Sign in before adding a profile photo.', 'error');
      return;
    }
    if (!file.type.startsWith('image/')) {
      UI.toast('Choose an image file for your profile photo.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      UI.toast('Choose an image smaller than 5 MB.', 'error');
      return;
    }

    let objectUrl;
    try {
      objectUrl = URL.createObjectURL(file);
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error('That image could not be opened. Choose another photo.'));
        image.src = objectUrl;
      });

      const maxDimension = 320;
      const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Your browser could not process this photo.');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);

      const profilePhoto = canvas.toDataURL('image/jpeg', 0.8);
      if (!Store.updateUserProfilePhoto(user.id, profilePhoto)) {
        throw new Error('Could not save this photo. Try a smaller image.');
      }

      const updatedUser = { ...user, profilePhoto };
      [Admin, Employee, Owner].forEach((screen) => {
        if (screen.user && screen.user.id === user.id) screen.user.profilePhoto = profilePhoto;
      });
      document.querySelectorAll('[data-user-avatar]').forEach((avatar) => {
        if (avatar.dataset.userAvatar === user.id) avatar.innerHTML = UI.avatarContent(updatedUser);
      });
      UI.toast('Profile photo updated.');
    } catch (error) {
      console.error('Profile photo update failed', error);
      UI.toast(error instanceof Error ? error.message : 'Could not update your profile photo.', 'error');
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    }
  },
};

document.addEventListener('DOMContentLoaded', async () => {
  Auth.init();
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-action="profile-photo"]');
    if (trigger) trigger.closest('.topbar-right').querySelector('[data-profile-photo-input]').click();
  });
  document.addEventListener('change', (event) => {
    if (!event.target.matches('[data-profile-photo-input]')) return;
    const input = event.target;
    const file = input.files[0];
    input.value = '';
    if (file) App.updateProfilePhoto(file);
  });
  // Phones: the menu is a bottom tab bar that can scroll sideways, so keep the open page's tab in view.
  const revealActiveTab = () => {
    const nav = document.querySelector('.sidebar-nav');
    const active = nav && nav.querySelector('.sidebar-link.active');
    if (!active || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  };
  ['admin-view', 'employee-view', 'owner-view'].forEach((id) => {
    new MutationObserver(() => requestAnimationFrame(revealActiveTab))
      .observe(document.getElementById(id), { childList: true });
  });
  // Sign-in state: load the data for whoever is signed in, then show their dashboard.
  const boot = document.getElementById('boot');
  try {
    await Store.load();
  } catch (error) {
    console.error(error);
    UI.toast(`Couldn't load the dashboard: ${error.message || error}`, 'error');
  }
  if (boot) boot.hidden = true;
  App.route();

  // Signed out in another tab, or the session expired: go back to the login screen.
  Store.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT' && document.getElementById('auth-view').hidden) {
      setTimeout(() => App.route(), 0);
    }
  });
  // Coming back to the tab after a while: fetch what changed (e.g. teammates' new reports).
  let lastLoad = Date.now();
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || !Auth.current() || Store.isSaving()) return;
    if (Date.now() - lastLoad < 60 * 1000) return;
    lastLoad = Date.now();
    try { await Store.load(); App.refresh(); } catch (error) { console.error(error); }
  });
});
