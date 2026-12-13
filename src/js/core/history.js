var History = class {
  constructor() {
    this.reset(null);
  }
  reset(t, n = null) {
    ((this.undoStack = []),
      (this.redoStack = []),
      (this.current = t
        ? {
            json: JSON.stringify(t),
            slideId: n,
          }
        : null),
      (this.lastKey = null),
      (this.lastTime = 0));
  }
  record(t, n, a = null) {
    let i = JSON.stringify(t);
    if (this.current && i === this.current.json) return false;
    let o = Date.now();
    return (
      !(a && a === this.lastKey && o - this.lastTime < 1500) &&
        this.current &&
        (this.undoStack.push(this.current), this.undoStack.length > 150 && this.undoStack.shift()),
      (this.current = {
        json: i,
        slideId: n,
      }),
      (this.redoStack = []),
      (this.lastKey = a),
      (this.lastTime = o),
      true
    );
  }
  canUndo() {
    return this.undoStack.length > 0;
  }
  canRedo() {
    return this.redoStack.length > 0;
  }
  undo() {
    if (!this.undoStack.length) return null;
    let t = this.current;
    return (
      this.redoStack.push(t),
      (this.current = this.undoStack.pop()),
      (this.lastKey = null),
      {
        deck: JSON.parse(this.current.json),
        slideId: t.slideId || this.current.slideId,
      }
    );
  }
  redo() {
    return this.redoStack.length
      ? (this.undoStack.push(this.current),
        (this.current = this.redoStack.pop()),
        (this.lastKey = null),
        {
          deck: JSON.parse(this.current.json),
          slideId: this.current.slideId,
        })
      : null;
  }
};

export { History };
