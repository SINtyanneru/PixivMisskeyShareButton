console.info("PixivにMisskeyのシェアボタンを追加する");

//シェア先インスタンス（misskey-hubの共有ページで最初から選ばれているインスタンス）
const INSTANCE = "eth.rumiserver.com";

let last_url = "";
let share_text = "";
let menu_observer = null;

setInterval(() => {
	if (location.href !== last_url) {
		last_url = location.href;
		on_url_change();
	}
}, 200);

async function on_url_change() {
	stop_menu_observer();

	const match = location.pathname.match(/\/artworks\/(\d+)/);
	if (match == null) return;

	const illust = await get_illust(match[1]);
	if (illust == null) return;
	//ページが変わっていたら捨てる
	if (location.pathname.includes("/artworks/" + match[1]) == false) return;

	share_text = `${illust.title} | ${illust.author} #pixiv ${location.href}`;
	start_menu_observer();
}

//シェアメニューが開かれたらMisskeyの項目を足す
function start_menu_observer() {
	menu_observer = new MutationObserver(() => {
		add_misskey_item();
	});
	menu_observer.observe(document.body, {childList: true, subtree: true});
	add_misskey_item();
}

function stop_menu_observer() {
	if (menu_observer != null) {
		menu_observer.disconnect();
		menu_observer = null;
	}
}

//既存のX(Twitter)シェア項目を複製してMisskey用に書き換える。
//クラス名を決め打ちしないので、Pixiv側のビルドでハッシュが変わっても壊れない。
function add_misskey_item() {
	if (document.querySelector("[data-misskey-share-item]") != null) return;

	const twitter_a = document.querySelector('a[href*="twitter.com/intent"], a[href*="x.com/intent"]');
	if (twitter_a == null) return;

	const item = twitter_a.closest("li") || twitter_a.parentElement;
	if (item == null) return;

	const misskey_item = item.cloneNode(true);
	misskey_item.setAttribute("data-misskey-share-item", "1");

	const misskey_a = misskey_item.querySelector("a") || misskey_item;
	misskey_a.href = `https://misskey-hub.net/ja/share/?text=${encodeURIComponent(share_text)}&visibility=public&localOnly=0&manualInstance=${INSTANCE}`;
	misskey_a.target = "_blank";
	misskey_a.rel = "noopener noreferrer";

	//アイコンをMisskeyのものに差し替える（SVGがあればIMGに置き換える）
	const icon = document.createElement("IMG");
	icon.src = "https://assets.misskey-hub.net/public/icon.png";
	icon.style.width = "24px";
	icon.style.height = "24px";
	const old_icon = misskey_a.querySelector("svg, img");
	if (old_icon != null) {
		old_icon.replaceWith(icon);
	} else {
		misskey_a.prepend(icon);
	}

	//文字をMisskeyに差し替える
	replace_text(misskey_a, "Misskey");

	item.parentElement.appendChild(misskey_item);
}

//要素内のテキストノードのうち、X/Twitter等の表示名らしいものを置き換える
function replace_text(element, new_text) {
	const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
	let node;
	let replaced = false;
	while ((node = walker.nextNode()) != null) {
		const text = node.nodeValue.trim();
		if (text == "") continue;
		if (replaced == false) {
			node.nodeValue = new_text;
			replaced = true;
		} else {
			node.nodeValue = "";
		}
	}
	if (replaced == false) {
		const span = document.createElement("SPAN");
		span.innerText = new_text;
		element.appendChild(span);
	}
}

//イラスト情報をPixivのAPIから取る（DOMのクラス名に依存しない）。
//失敗したらDOMから拾う。
async function get_illust(illust_id) {
	try {
		const response = await fetch(`https://www.pixiv.net/ajax/illust/${illust_id}`, {credentials: "include"});
		if (response.ok) {
			const json = await response.json();
			if (json.error == false && json.body != null) {
				return {
					title: json.body.title,
					author: json.body.userName
				};
			}
		}
	} catch (e) {
		//DOMフォールバックへ
	}

	return get_illust_from_dom();
}

function get_illust_from_dom() {
	return new Promise((resolve) => {
		let count = 0;
		const timer = setInterval(() => {
			count++;
			const title_element = document.querySelector("h1");
			const author_element = document.querySelector('a[href^="/users/"]');
			if (title_element != null && author_element != null) {
				clearInterval(timer);
				resolve({
					title: title_element.innerText.trim(),
					author: author_element.innerText.trim()
				});
			} else if (count >= 20) {
				clearInterval(timer);
				resolve(null);
			}
		}, 500);
	});
}
