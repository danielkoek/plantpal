// eslint-disable-next-line import/no-unresolved
import { html } from "https://cdn.jsdelivr.net/npm/lit-html/static.js";
export default (/** @type {URL} */ url) => html`
  <svg
    xmlns="http://www.w3.org/2000/svg"
    xmlns:xlink="http://www.w3.org/1999/xlink"
    viewBox="-50 0 200 100"
  >
    <g id="qrcode" />
    <foreignObject x="-50" y="0" width="100" height="100">
        <script type="application/ecmascript" src="qrcode.js"></script>
        <script type="application/ecmascript">
          var elem = document.getElementById("qrcode");
          var qrcode = new QRCode(elem, {
              width : 100,
              height : 100
           text: ${url.href}
          });

          function makeCode () {
              var elText = document.getElementById("text");

              if (elText.value === "") {
                  //alert("Input a text");
                  //elText.focus();
                  return;
              }

              qrcode.makeCode(elText.value);
          }

          makeCode();

          document.getElementById("text").onkeyup = function (e) {
                  makeCode();
          };
        </script>
  </svg>
`;
