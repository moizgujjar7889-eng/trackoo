/** v75: share the score of the run that just ended (phone share sheet, otherwise copy to the clipboard). */
const btn = document.getElementById('shareBtn');
if (btn) btn.innerHTML = `<i style="width:24px;height:24px;margin-right:6px;filter:drop-shadow(0 2px 0 #0007);flex:none;background:url('data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2032%2032%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27g%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20stop-color%3D%27%23fff3b0%27/%3E%3Cstop%20offset%3D%27.5%27%20stop-color%3D%27%23ffc61a%27/%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23c77a00%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Cg%20fill%3D%27url%28%23g%29%27%20stroke%3D%27%237a4a00%27%20stroke-width%3D%271.4%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M4%2017%2028%204%2021%2028l-5-8z%27/%3E%3C/g%3E%3C/svg%3E') center/contain no-repeat"></i>SHARE`;
btn?.addEventListener('click', async () => {
  const score = document.getElementById('overScore')?.textContent?.trim() || '0';
  const url = location.origin + location.pathname;
  const text = `I scored ${score} in TRACKOO! Can you beat it? ${url}`;
  try {
    if (navigator.share) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      const was = btn.innerHTML;
      btn.textContent = 'COPIED';
      setTimeout(() => (btn.innerHTML = was), 1500);
    }
  } catch {
    /* share sheet closed */
  }
});
