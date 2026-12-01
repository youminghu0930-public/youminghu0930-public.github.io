Five configured snapshot highlights copied from the local golf-swing-analysis-poc project, materials/data/snapshot.json and snapshot-catalog.json. Source framing uses a 560 × 440 viewer, proportional image fitting, and the original automatic trajectory framing. Original images and coordinates are preserved.

The spotlight canvas algorithm is copied from snapshot-viewer.js:addShade, including radius, history-dependent width/opacity, lighten union, and destination-out compositing. The source canvas is proportionally scaled with the foreground viewport; no Gaussian blur is added.
