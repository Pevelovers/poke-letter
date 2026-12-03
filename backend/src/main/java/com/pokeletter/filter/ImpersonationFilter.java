package com.pokeletter.filter;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/**
 * 운영자 사칭 단어 감지 (POL-TRE-02, TD-15·30). 트리 주인 닉네임과 유나이트 작성자 닉네임에서 거절한다. 개인 트리 익명
 * 메시지 닉네임은 트리 주인만 읽어 적용하지 않는다.
 *
 * <p>사전은 {@code filter/impersonation.txt}에 한 줄에 한 단어로 둔다. 비교 전에 다음을 지운다:
 * 대소문자, 전각 문자(ＡＤＭＩＮ), 악센트(é → e), 글자가 아닌 것(공백·특수문자·숫자).
 */
@Component
public class ImpersonationFilter {

	private static final String DICTIONARY = "filter/impersonation.txt";

	private final List<String> words;

	public ImpersonationFilter() {
		this(load());
	}

	ImpersonationFilter(Collection<String> words) {
		this.words = words.stream().map(ImpersonationFilter::normalize).filter(word -> !word.isEmpty()).toList();
	}

	/** 사칭 단어가 하나라도 있으면 {@code true}. 어떤 단어인지는 알려 주지 않는다. */
	public boolean contains(String text) {
		String normalized = normalize(text);
		return words.stream().anyMatch(normalized::contains);
	}

	/**
	 * 호환 분해(NFKD)로 전각 문자와 악센트를 떼어 내고 결합 문자를 지운 뒤 한글을 다시 합친다(NFC). 그다음 글자만 남기고
	 * 소문자로 바꾼다.
	 */
	static String normalize(String text) {
		String decomposed = Normalizer.normalize(text, Normalizer.Form.NFKD).replaceAll("\\p{M}", "");
		String composed = Normalizer.normalize(decomposed, Normalizer.Form.NFC);
		StringBuilder builder = new StringBuilder(composed.length());
		composed.codePoints().filter(Character::isLetter).forEach(builder::appendCodePoint);
		return builder.toString().toLowerCase(Locale.ROOT);
	}

	private static List<String> load() {
		try (BufferedReader reader = new BufferedReader(
				new InputStreamReader(new ClassPathResource(DICTIONARY).getInputStream(), StandardCharsets.UTF_8))) {
			return reader.lines().map(String::strip).filter(line -> !line.isEmpty() && !line.startsWith("#")).toList();
		}
		catch (IOException exception) {
			throw new UncheckedIOException("사칭 단어 사전을 읽지 못했다: " + DICTIONARY, exception);
		}
	}

}
