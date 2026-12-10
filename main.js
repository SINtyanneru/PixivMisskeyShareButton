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

function misskey_share_url() {
	return `https://misskey-hub.net/ja/share/?text=${encodeURIComponent(share_text)}&visibility=public&localOnly=0&manualInstance=${INSTANCE}`;
}

//既存のX(Twitter)シェア項目を複製してMisskey用に書き換える。
//クラス名を決め打ちしないので、Pixiv側のビルドでハッシュが変わっても壊れない。
function add_misskey_item() {
	//既にある場合は、作品が変わっていたらリンク先だけ新しい共有文に合わせる
	const existing = document.querySelector("[data-misskey-share-item]");
	if (existing != null) {
		const existing_a = existing.querySelector("a") || existing;
		if (existing_a.href !== misskey_share_url()) {
			existing_a.href = misskey_share_url();
		}
		return;
	}

	const twitter_a = document.querySelector('a[href*="twitter.com/intent"], a[href*="x.com/intent"]');
	if (twitter_a == null) return;

	const item = twitter_a.closest("li") || twitter_a.parentElement;
	if (item == null) return;

	const misskey_item = item.cloneNode(true);
	misskey_item.setAttribute("data-misskey-share-item", "1");

	const misskey_a = misskey_item.querySelector("a") || misskey_item;
	misskey_a.href = misskey_share_url();
	misskey_a.target = "_blank";
	misskey_a.rel = "noopener noreferrer";

	//複製元の計測用クラス・属性が残るとXのクリックとして数えられるので外す
	for (const class_name of [...misskey_a.classList]) {
		if (class_name.startsWith("gtm-")) {
			misskey_a.classList.remove(class_name);
		}
	}
	misskey_a.removeAttribute("data-gtm-category");
	misskey_a.removeAttribute("data-gtm-label");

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

	//SNSシェア項目の並びの最後に入れる（末尾に足すと区切り線と
	//「コレクションを作成」の下に出てしまう）
	let insert_after = item;
	const sns_a_list = document.querySelectorAll('a[href*="twitter.com/intent"], a[href*="x.com/intent"], a[href*="facebook.com/sharer"], a[href*="pawoo.net/share"]');
	for (const sns_a of sns_a_list) {
		const sns_item = sns_a.closest("li");
		if (sns_item != null && sns_item.parentElement === item.parentElement) {
			insert_after = sns_item;
		}
	}
	insert_after.after(misskey_item);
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
