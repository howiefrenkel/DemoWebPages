  window.addEventListener("load", function() {
	var thumb = document.querySelectorAll(".vidyard-player-embed");
	var iconPlay = document.querySelectorAll(".vd-icon-play");
	const playerSrc = "https://play.vidyard.com/embed/v4.js";
	let scriptAdded = false;

	function loadPlayer(el) {
		if (scriptAdded) return; // safeguard against double clicks
		scriptAdded = true;
		
		thumb.forEach(element => {
				if( element != el ) element.dataset.autoplay = 0;			
		});
		
		const s = document.createElement("script");
		s.src = playerSrc;
		s.async = true;
		document.body.appendChild(s);

//		var intervalId = setInterval(() => {
//			if ( typeof vidyardEmbed === 'undefined') return;

		new Promise(res => window.vidyardEmbed
		  ? res(window.vidyardEmbed)
		  : (window['onVidyardAPI'] = (vyApi) => res(vyApi))
		).then((vyApi) => {
		  console.log('The Vidyard API is ready ', vyApi);
		  
		   if(el.dataset.type == "lightbox"){
                setTimeout( function(){ 
                    el.previousElementSibling.querySelector(".vidyard-lightbox-image").click() }, 2000);

             }
		  
		  vidyardEmbed.api.addReadyListener((_, player) => {
				const name = player.metadata.name; 
				const url = player.iframe.getAttribute("src");
				let hasStarted = false;
				let hasCompleted = false;
				
				iconPlay.forEach(element => {
					element.style.display = 'none';
				});
				
				vidyardEmbed.api.progressEvents(({
					chapter,
					event,
					player
				}) => {
					const {
						name
					} = player.metadata.chapters_attributes[chapter].video_attributes;
					window.adobeDataLayer.push({
						"event": "video-views",
						"eventinfo": {
							"eventName": "Video Views",
							"videoURL": url,
							"videoStatus": event + "%",
							"videoTitle": name
						}
					});
				}, [25, 50, 75]);
				player.on('play', function() {
					if (hasStarted && !hasCompleted) return;
					hasStarted = true;
					hasCompleted = false;
					window.adobeDataLayer.push({
						"event": "video-views",
						"eventinfo": {
							"eventName": "Video Views",
							"videoURL": url,
							"videoStatus": "Start",
							"videoTitle": name
						}
					});
				});
				player.on('playerComplete', function() {
					window.adobeDataLayer.push({
						"event": "video-views",
						"eventinfo": {
							"eventName": "Video Views",
							"videoURL": url,
							"videoStatus": "Completed",
							"videoTitle": name
						}
					});
					hasCompleted = true;
				});
			},);
		  
		  
		  
		  
		});
			
			
		//	clearInterval(intervalId);
		//}, 100);
	};

	if (thumb.length > 0) {
		thumb.forEach((element, index) => {
			element.addEventListener('click', () => {
			  loadPlayer(element);
			});
		});
	}
});	