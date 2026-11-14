import ExpoModulesCore
import UIKit

// iOS 26 탭 바는 그 뒤로 지나가는 스크롤 뷰에 가장자리 효과(흐림·흐려짐)를 건다. 대화 목록은 뒤집혀(scaleY -1) 있어서
// 이 효과가 탭 바 근처가 아니라 목록 전체를 흐리게 칠한다(D-159). 이 뷰로 감싼 스크롤 뷰는 네 가장자리 효과를 끈다.
// 탭 바·입력창 뒤 대화는 유리가 굴절해 보여 주고, 화면 맨 아래 옅은 흐려짐은 JS(BottomEdge)가 그린다.
public class LabreScrollEdgeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("LabreScrollEdge")
    View(LabreScrollEdgeOffView.self) {}
  }
}

public final class LabreScrollEdgeOffView: ExpoView {
  public override func didAddSubview(_ subview: UIView) {
    super.didAddSubview(subview)
    setNeedsLayout()
  }

  public override func didMoveToWindow() {
    super.didMoveToWindow()
    hideEdgeEffects(in: self)
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    hideEdgeEffects(in: self)
  }

  private func hideEdgeEffects(in view: UIView) {
    for child in view.subviews {
      if let scroll = child as? UIScrollView {
        if #available(iOS 26.0, *) {
          scroll.topEdgeEffect.isHidden = true
          scroll.bottomEdgeEffect.isHidden = true
          scroll.leftEdgeEffect.isHidden = true
          scroll.rightEdgeEffect.isHidden = true
        }
        // 스크롤 뷰 안(말풍선들)은 더 볼 필요가 없다.
        continue
      }
      hideEdgeEffects(in: child)
    }
  }
}
