
(() => {
  "use strict";

  class MEMediaEngine extends EventTarget {
    constructor() {
      super();

      this.queue = [];
      this.index = -1;
      this.media = document.createElement("audio");
      this.media.preload = "metadata";
      this.media.crossOrigin = "anonymous";

      this.objectUrls = new Map();
      this.repeat = false;
      this.shuffle = false;

      this.bindEvents();
    }

    bindEvents() {
      const events = [
        "play", "pause", "ended", "timeupdate",
        "loadedmetadata", "durationchange", "error",
        "waiting", "playing"
      ];

      events.forEach(name => {
        this.media.addEventListener(name, () => {
          this.emit(name, this.getState());
        });
      });

      this.media.addEventListener("ended", () => {
        if (this.repeat) {
          this.media.currentTime = 0;
          this.play();
        } else {
          this.next();
        }
      });
    }

    emit(type, detail = {}) {
      this.dispatchEvent(new CustomEvent(type, { detail }));
    }

    get current() {
      return this.queue[this.index] || null;
    }

    getState() {
      return {
        current: this.current,
        index: this.index,
        playing: !this.media.paused,
        currentTime: this.media.currentTime || 0,
        duration: Number.isFinite(this.media.duration)
          ? this.media.duration : 0,
        volume: this.media.volume,
        muted: this.media.muted,
        repeat: this.repeat,
        shuffle: this.shuffle
      };
    }

    add(file) {
      if (!file) return null;

      const item = {
        id: crypto.randomUUID(),
        name: file.name || "Untitled media",
        type: file.type || "",
        size: file.size || 0,
        file,
        url: null
      };

      this.queue.push(item);
      this.emit("queuechange", this.queue);
      return item;
    }

    addUrl(url, name = "Online media") {
      if (!url || !/^https?:\/\//i.test(url)) {
        throw new Error("URL media tidak valid.");
      }

      const item = {
        id: crypto.randomUUID(),
        name,
        type: "online",
        size: 0,
        file: null,
        url
      };

      this.queue.push(item);
      this.emit("queuechange", this.queue);
      return item;
    }

    addMany(files) {
      return Array.from(files || []).map(file => this.add(file));
    }

    remove(id) {
      const position = this.queue.findIndex(item => item.id === id);
      if (position < 0) return;

      if (position === this.index) {
        this.stop();
        this.index = -1;
      } else if (position < this.index) {
        this.index--;
      }

      const item = this.queue.splice(position, 1)[0];

      if (item.url && item.url.startsWith("blob:")) {
        URL.revokeObjectURL(item.url);
      }

      this.emit("queuechange", this.queue);
    }

    clear() {
      this.stop();

      this.queue.forEach(item => {
        if (item.url && item.url.startsWith("blob:")) {
          URL.revokeObjectURL(item.url);
        }
      });

      this.queue = [];
      this.index = -1;
      this.emit("queuechange", this.queue);
    }

    load(index, autoplay = true) {
      if (index < 0 || index >= this.queue.length) return;

      this.index = index;
      const item = this.current;

      if (!item.url) {
        item.url = URL.createObjectURL(item.file);
      }

      this.media.src = item.url;
      this.media.load();

      this.emit("trackchange", item);

      if (autoplay) {
        this.play().catch(error => {
          this.emit("error", { message: error.message });
        });
      }
    }

    playIndex(index) {
      this.load(index, true);
    }

    async play() {
      if (!this.media.src && this.queue.length) {
        this.load(0, false);
      }

      if (!this.media.src) return;

      try {
        await this.media.play();
      } catch (error) {
        this.emit("playerror", { message: error.message });
        throw error;
      }
    }

    pause() {
      this.media.pause();
    }

    toggle() {
      return this.media.paused ? this.play() : this.pause();
    }

    stop() {
      this.media.pause();
      this.media.currentTime = 0;
    }

    next() {
      if (!this.queue.length) return;

      let nextIndex;

      if (this.shuffle && this.queue.length > 1) {
        do {
          nextIndex = Math.floor(Math.random() * this.queue.length);
        } while (nextIndex === this.index);
      } else {
        nextIndex = this.index + 1;
      }

      if (nextIndex >= this.queue.length) {
        if (this.repeat) nextIndex = 0;
        else {
          this.stop();
          return;
        }
      }

      this.load(nextIndex);
    }

    previous() {
      if (!this.queue.length) return;

      if (this.media.currentTime > 3) {
        this.media.currentTime = 0;
        return;
      }

      const previousIndex = this.index > 0
        ? this.index - 1
        : this.queue.length - 1;

      this.load(previousIndex);
    }

    seek(time) {
      if (!Number.isFinite(time)) return;
      const duration = this.media.duration || 0;
      this.media.currentTime = Math.max(0, Math.min(time, duration));
    }

    setVolume(value) {
      this.media.volume = Math.max(0, Math.min(1, Number(value)));
    }

    setRepeat(value) {
      this.repeat = Boolean(value);
      this.emit("statechange", this.getState());
    }

    setShuffle(value) {
      this.shuffle = Boolean(value);
      this.emit("statechange", this.getState());
    }

    getQueue() {
      return [...this.queue];
    }

    getElement() {
      return this.media;
    }
  }

  window.MEMediaEngine = new MEMediaEngine();
})();
