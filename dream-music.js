"use strict";

window.dreamMusic = (() => {
  const input = document.getElementById("dream-recording");
  const reset = document.getElementById("dream-reset");
  const status = document.getElementById("dream-music-status");
  const defaultTrack=document.createElement("audio");
  defaultTrack.src="dream-recording.mp3";
  defaultTrack.preload="auto";
  defaultTrack.volume=.36;
  let recording={media:defaultTrack};
  let pending;
  let failed = false;
  let wasPlaying = false;
  status.textContent = "默认播放随游戏附带的录屏音轨";
  reset.hidden=false;

  function release(item) {
    if(!item) return;
    item.media.pause();
    item.media.removeAttribute("src");
    item.media.load();
    if(item.url) URL.revokeObjectURL(item.url);
  }

  input.addEventListener("change", () => {
    const file = input.files[0];
    input.value = "";
    if(!file) return;
    const media = document.createElement("video");
    media.preload = "auto";
    media.volume = .36;
    media.playsInline = true;
    const candidate = {media,url:URL.createObjectURL(file)};
    const oldPending = pending;
    pending = candidate;
    release(oldPending);
    status.textContent = "正在读取录屏…";

    media.addEventListener("loadeddata", () => {
      if(pending!==candidate) return;
      if(!Number.isFinite(media.duration) || media.duration<=82 || (media.audioTracks && media.audioTracks.length===0)) {
        reject();
        return;
      }
      pending = null;
      const oldRecording = recording;
      recording = candidate;
      release(oldRecording);
      failed = wasPlaying = false;
      reset.hidden = false;
      status.textContent = "已导入 "+file.name;
    }, {once:true});

    function reject() {
      if(pending!==candidate) return;
      pending = null;
      release(candidate);
      status.textContent = "无法读取这段录屏的音轨。请选择超过 1 分 22 秒、带声音的 MP4、MOV 或音频文件。";
    }

    media.addEventListener("error",reject,{once:true});
    media.src = candidate.url;
  });

  reset.addEventListener("click", () => {
    const oldRecording = recording;
    const oldPending = pending;
    recording = pending = null;
    wasPlaying = failed = false;
    release(oldRecording);
    release(oldPending);
    reset.hidden = true;
    status.textContent = "已恢复《卡农》";
  });

  return {
    position() { return recording && !failed && !recording.media.error ? recording.media.currentTime : null; },
    duration() { return recording && !failed && !recording.media.error ? recording.media.duration : null; },
    pause() {
      recording?.media.pause();
      wasPlaying=false;
    },
    rewind() {
      if(!recording) return;
      const {media}=recording;
      media.pause();
      if(media.currentTime>0) media.currentTime=0;
      media.playbackRate=1;
      wasPlaying=failed=false;
    },
    update(playing,muted,inDream,rate=1,volume=1) {
      if(!recording) return false;
      const active = recording;
      const {media} = active;
      media.muted = muted;
      media.volume=.36*volume;
      // Keep unusual imported recordings within the browser's audible rate range.
      const playbackRate=Math.max(.25,Math.min(4,rate));
      if(media.playbackRate!==playbackRate) media.playbackRate=playbackRate;
      if(!inDream) {
        if(wasPlaying) media.pause();
        wasPlaying = false;
        if(media.currentTime>0) media.currentTime = 0;
        failed = false;
        return false;
      }
      if(playing && !wasPlaying && !failed) {
        media.play().catch(() => {
          if(recording!==active || !wasPlaying) return;
          failed = true;
          status.textContent = "录屏音轨播放失败，已使用《卡农》";
        });
      } else if(!playing && wasPlaying) {
        media.pause();
      }
      wasPlaying = playing;
      return !failed && !media.error;
    }
  };
})();
