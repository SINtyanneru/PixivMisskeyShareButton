console.info("PixivにMisskeyのシェアボタンを追加する");

const timing = 10;

let last_url = "";
setInterval(async () => {
	if (location.href !== last_url) {
		last_url = location.href;

		//イラストのページ
		if (/\/artworks\/(.*)/.test(location.pathname)) {
			const illust = await get_illust();
			const text = `${illust.title} | ${illust.author} #pixiv ${location.href}`;

			document.querySelector(".sc-f2412021-2.hsAsdT").childNodes[0].addEventListener("click", (e)=>{
				setTimeout(() => {
					let share_menu = document.querySelector(".sc-f1aef4e2-0.ctWjjt");
					if (share_menu == null) return;

					let share_item = document.createElement("LI");
					share_item.className = "sc-f1aef4e2-2 sc-f1aef4e2-3 dZgZAS bRSORl";
					share_menu.childNodes[0].appendChild(share_item);

					let share_a = document.createElement("A");
					share_a.className = "sc-f1aef4e2-6 fzPvNh gtm-share-by-twitter-in-detail-click";
					share_a.target = "_blank";
					share_a.href = `https://misskey-hub.net/ja/share/?text=${encodeURIComponent(text)}&visibility=public&localOnly=0&manualInstance=eth.rumiserver.com`;
					share_item.appendChild(share_a);

					let share_icon = document.createElement("IMG");
					share_icon.src = "https://assets.misskey-hub.net/public/icon.png";
					share_icon.style.width = "24px";
					share_icon.style.height = "24px";
					share_a.appendChild(share_icon);

					let share_text = document.createElement("SPAN");
					share_text.innerText = "Misskey";
					share_a.appendChild(share_text);
				}, timing);
			});
		}
	}
}, 200);

async function get_illust() {
	return new Promise((resolve, reject) => {
		setInterval(() => {
			if (document.querySelector(".sc-d4cbc2e2-3.jRicjE") != null && document.querySelector(".sc-8f427104-6.efKWBE") != null) {
				const title = document.querySelector(".sc-d4cbc2e2-3.jRicjE").innerText;
				const author = document.querySelector(".sc-8f427104-6.efKWBE").childNodes[0].innerText;
				resolve({
					title: title,
					author: author
				});
			}
		}, 500);
	});
}