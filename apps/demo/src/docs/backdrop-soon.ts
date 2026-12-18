// Tiny copies of the backdrop photos (32×20 WebP), inlined in the page so it shows the photo's
// colours before the photo itself has loaded. Made from public/images with:
//   ffmpeg -i <photo> -vf scale=32:20 -c:v libwebp -q:v 70 tiny.webp
export const BACKDROP_SOON: Record<string, string> = {
  sky: 'data:image/webp;base64,UklGRpoAAABXRUJQVlA4II4AAADQBACdASogABQAPp0+mUgloyKhMAgAsBOJQBOmUABflJjmG+HJjRV+nqxo3FGDgAD+6IEGDiFNK95MoNuVc/oSpKu+4XjPR1LFCg/TfVNli3LhS5IylZvjZsxk6wpWLoTZ39OvY7K9Gy/5xHvijMK5ER6QO3HHd8qhpWPPYPn28ode0LEj6ULKRogqKwAA',
  dusk: 'data:image/webp;base64,UklGRn4AAABXRUJQVlA4IHIAAADQAwCdASogABQAPp0+mUgloyKhMAgAsBOJQBdiP/wHkjHw5Bo3cgAA/t9ftRh470cdjIpcHd8A9FAJ/nYmAcQvZMjPa9bXx8fS+mW8iL5+2Fk8PwFzL1/iMunGy4Yv+VTL6g5WI05P+b/qL9XcnNQsYAA=',
  mint: 'data:image/webp;base64,UklGRuYAAABXRUJQVlA4INoAAABQBQCdASogABQAPp1Amkglo6KhMAgAsBOJYgC2yCF5JVRP3qCY3z49UFNKt4WDcyDodOAA/vYSrYrvJWt7a/m+baHicJgzXbdmMEZCOr2ngnz7+eDXqcJsGOodZ0AvlD5G9bdFozgiCRGFJ72zKEFjDo0oB5oWM0HLrPUPsNElhty3r0fHEWBfky/LirtbZdNTisWU5mw9D58n+u45OLi9sndMvwH8pU9zhe/msVMhf1cwEQGoRnVmJr62LhjXNairijs7ClGD52vE3NWFRz1m3KiVKCn/sXdAAA==',
  night: 'data:image/webp;base64,UklGRrYAAABXRUJQVlA4IKoAAAAQBACdASogABQAPpU6lkgloyIhMAwAsBKJQAALeg/7cnLWsR9a02iXoAD+9H8QQyzLXTbhQPY9TVdreEnSUoSDuCaQzd2BDPSRc6xk6Sh1RGGDO4iRnjgDgd1VZn//kdhJ0g7/hb9GT16mhN3ed671IayqjZ3bVIPubd52SyKte9isI1rvcHvv6kISqO2F32XtwccexgUAhQXpKltymiSJcSpmMQjMyaAAAA==',
};
