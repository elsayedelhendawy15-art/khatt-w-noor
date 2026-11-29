const camera = {
    x: 0, y: 0, zoom: 1,
    targetX: 0, targetY: 0, targetZoom: 1,
    
    update() {
        this.x += (this.targetX - this.x) * 0.05;
        this.y += (this.targetY - this.y) * 0.05;
        this.zoom += (this.targetZoom - this.zoom) * 0.05;
    },
    
    apply(ctx, canvas) {
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.scale(this.zoom, this.zoom);
        ctx.translate(-canvas.width / 2 - this.x, -canvas.height / 2 - this.y);
    }
};
