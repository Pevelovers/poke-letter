package com.pokeletter.unite;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 유나이트 작별 편지에서 고르는 주력 포켓몬 (TD-20). 이미지 주소는 저장하지 않고 {@link #getSlug() slug}로 만든다
 * (TD-22).
 */
@Entity
@Table(name = "unite_characters")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UniteCharacter {

	/** {@code 도감 번호 × 100 + 폼 번호}. 다시 시드해도 바뀌지 않는다. */
	@Id
	private Integer id;

	@Column(name = "dex_no", nullable = false)
	private Integer dexNo;

	@Column(nullable = false, length = 20)
	private String form;

	@Column(name = "name_ko", nullable = false, length = 50)
	private String nameKo;

	/** 영어 이름이자 이미지 파일 이름 (예: {@code mr-mime}, {@code mewtwo-mega-x}). */
	@Column(nullable = false, length = 40)
	private String slug;

	@Column(name = "sort_order", nullable = false)
	private Integer sortOrder;

	@Column(nullable = false)
	private boolean active;

	public UniteCharacter(Integer id, Integer dexNo, String form, String nameKo, String slug, Integer sortOrder) {
		this.id = id;
		this.dexNo = dexNo;
		this.form = form;
		this.nameKo = nameKo;
		this.slug = slug;
		this.sortOrder = sortOrder;
		this.active = true;
	}

	/** 전신 이미지. 포켓몬 선택 화면과 열린 편지에 쓴다. */
	public String fullImagePath() {
		return "/unite/full/" + slug + ".webp";
	}

	/** 얼굴 확대 이미지. 트리 장식이고 FE가 우표 모양으로 가공한다. */
	public String stampImagePath() {
		return "/unite/stamp/" + slug + ".webp";
	}

}
