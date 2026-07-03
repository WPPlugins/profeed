(function () {
	const assets = window.profeedwpFreemiusPricing || {};
	const plans = [
		{
			key: "single",
			title: "Single site",
			description: "Add unlimited LinkedIn feeds to one WordPress site.",
			feature: "Use on 1 website",
			icon: assets.singleIcon,
		},
		{
			key: "freelancer",
			title: "Freelancer",
			description: "Use ProFeedWP on up to 5 client sites or projects.",
			feature: "Use on 5 websites",
			icon: assets.freelancerIcon,
		},
		{
			key: "agency",
			title: "Agency",
			description: "Unlimited sites and feeds. Perfect for teams managing multiple clients.",
			feature: "Unlimited number of websites",
			icon: assets.agencyIcon,
		},
	];

	function setText(root, selector, text) {
		const element = root.querySelector(selector);

		if (element && element.textContent !== text) {
			element.textContent = text;
		}
	}

	function addPlanArt(card, plan) {
		if (!plan.icon || card.querySelector(".profeedwp-pricing-art")) {
			return;
		}

		const title = card.querySelector(".fs-plan-title");
		const art = document.createElement("div");
		const image = document.createElement("img");

		art.className = "profeedwp-pricing-art";
		image.src = plan.icon;
		image.alt = "";
		image.loading = "lazy";
		art.appendChild(image);

		if (title) {
			title.insertAdjacentElement("afterend", art);
		}
	}

	function normalizeFeature(card, plan) {
		const featureItems = Array.from(card.querySelectorAll(".fs-plan-features li, .fs-plan-support li"));
		const target = featureItems.find((item) => /site|website|license|install/i.test(item.textContent));

		if (target) {
			target.textContent = plan.feature;
		}
	}

	function setImportantStyle(element, property, value) {
		if (element) {
			element.style.setProperty(property, value, "important");
		}
	}

	function normalizeCardStyles(card, plan) {
		const title = card.querySelector(".fs-plan-title");
		const description = card.querySelector(".fs-plan-description");
		const titleColor = plan.key === "agency" ? "#fff" : "#000";

		setImportantStyle(card, "max-width", "none");
		setImportantStyle(card, "min-width", "0");
		setImportantStyle(card, "width", "auto");

		if (title) {
			setImportantStyle(title, "background", "transparent");
			setImportantStyle(title, "border", "0");
			setImportantStyle(title, "box-shadow", "none");
			setImportantStyle(title, "color", titleColor);
			setImportantStyle(title, "padding", "0");
			setImportantStyle(title, "text-align", "left");
			setImportantStyle(title, "text-transform", "none");
			setImportantStyle(title, "width", "auto");
		}

		if (description) {
			setImportantStyle(description, "font-size", "17px");
			setImportantStyle(description, "line-height", "1.45");
			setImportantStyle(description, "text-transform", "none");

			description.querySelectorAll("*").forEach((node) => {
				setImportantStyle(node, "text-transform", "none");
			});
		}

		if (plan.key === "agency") {
			card.querySelectorAll(
				"h1,h2,h3,p,li,span,strong,small,i,svg,.fs-icon,.fs-plan-title,.fs-plan-description,.fs-selected-pricing-amount,.fs-selected-pricing-amount-cycle,.fs-selected-pricing-license-quantity,.fs-undiscounted-price,.fs-licenses,.fs-plan-support,.fs-plan-features"
			).forEach((node) => {
				setImportantStyle(node, "color", "#fff");
				setImportantStyle(node, "fill", "#fff");
			});
		}
	}

	function brandPricing() {
		const root = document.querySelector("#fs_pricing_app");

		if (!root) {
			return false;
		}

		setText(root, ".fs-page-title h1", "Plans and Pricing");
		setText(root, ".fs-page-title h3", "Choose the plan that fits your site or client work.");

		const packages = root.querySelector(".fs-section--packages .fs-packages");

		if (packages) {
			setImportantStyle(packages, "display", "grid");
			setImportantStyle(packages, "gap", "32px");
			setImportantStyle(packages, "grid-template-columns", "repeat(3, minmax(0, 1fr))");
			setImportantStyle(packages, "max-width", "1240px");
			setImportantStyle(packages, "width", "min(100%, 1240px)");
		}

		const cards = Array.from(root.querySelectorAll(".fs-section--packages .fs-package")).filter(
			(card) => !card.classList.contains("fs-placeholder")
		);

		cards.slice(0, plans.length).forEach((card, index) => {
			const plan = plans[index];

			card.classList.add("profeedwp-pricing-card", "profeedwp-pricing-card--" + plan.key);
			setText(card, ".fs-plan-title", plan.title);
			setText(card, ".fs-plan-description", plan.description);
			setText(card, ".fs-upgrade-button", "Buy now");
			addPlanArt(card, plan);
			normalizeFeature(card, plan);
			normalizeCardStyles(card, plan);
		});

		return cards.length >= plans.length;
	}

	const observer = new MutationObserver(() => {
		brandPricing();
	});

	observer.observe(document.documentElement, {
		childList: true,
		subtree: true,
	});

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", brandPricing);
	} else {
		brandPricing();
	}
})();
