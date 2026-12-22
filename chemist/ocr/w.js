/* Reader worker: serves the English data from this folder, then starts the Tesseract worker. */
importScripts('eng-data.js');
(function () {
  var b = atob(self.ENG_GZ_B64), u = new Uint8Array(b.length);
  for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  self.ENG_GZ_B64 = null;
  var f = self.fetch;
  self.fetch = function (url) {
    if (String(url).indexOf('traineddata') >= 0) return Promise.resolve(new Response(u.slice(0)));
    return f.apply(self, arguments);
  };
})();
importScripts('worker.min.js');
