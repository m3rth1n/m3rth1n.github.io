import React from 'react';
const exports = {};

  
  function toStyle(v) {
    if (!v) return {};
    var s = {}, t = [];
    if (v.opacity !== undefined) s.opacity = v.opacity;
    if (v.x !== undefined) t.push('translateX(' + v.x + 'px)');
    if (v.y !== undefined) t.push('translateY(' + v.y + 'px)');
    if (v.scale !== undefined) t.push('scale(' + v.scale + ')');
    if (t.length) s.transform = t.join(' ');
    return s;
  }
  var cache = {};
  function make(tag) {
    if (cache[tag]) return cache[tag];
    var C = React.forwardRef(function (props, ref) {
      var initial = props.initial, animate = props.animate, transition = props.transition || {};
      var rest = {};
      for (var k in props) {
        if (['initial', 'animate', 'exit', 'transition', 'layoutId', 'layout', 'whileTap', 'whileHover', 'variants'].indexOf(k) < 0) rest[k] = props[k];
      }
      var dur = (transition.duration || 0.3);
      var st = React.useState(initial ? false : true), done = st[0], setDone = st[1];
      React.useEffect(function () {
        if (done) return;
        var id = requestAnimationFrame(function () { requestAnimationFrame(function () { setDone(true); }); });
        return function () { cancelAnimationFrame(id); };
      }, []);
      var style = Object.assign({}, rest.style || {});
      if (tag === 'path' && initial && initial.pathLength !== undefined) {
        style.strokeDasharray = 1;
        style.strokeDashoffset = done ? 0 : 1;
        style.transition = 'stroke-dashoffset ' + dur + 's ease-in-out';
        rest.pathLength = 1;
      } else if (initial) {
        Object.assign(style, toStyle(done ? animate : initial));
        style.transition = (style.transition ? style.transition + ',' : '') + 'opacity ' + dur + 's ease, transform ' + dur + 's ease';
      }
      rest.style = style;
      rest.ref = ref;
      return React.createElement(tag, rest);
    });
    cache[tag] = C;
    return C;
  }
  exports.motion = new Proxy({}, { get: function (_, tag) { return make(tag); } });
  exports.AnimatePresence = function (p) { return React.createElement(React.Fragment, null, p.children); };

export const motion = exports.motion;
export const AnimatePresence = exports.AnimatePresence;
