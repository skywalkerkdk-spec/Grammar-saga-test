package kr.mrkang.photocleaner;

import android.content.ContentUris;
import android.net.Uri;
import android.provider.MediaStore;

final class Photo {
    static final int NONE = -1, BLUR = 0, WRONG = 1, LIGHT = 2, SIMILAR = 3, SHOT = 4, CODE = 5;
    static final String[] NAME = {"초점이 안 맞거나 흔들린 사진", "잘못 찍힌 사진", "너무 어둡거나 하얀 사진", "거의 똑같은 사진", "화면 캡처", "오래된 바코드·QR"};
    static final String[] HELP = {
            "많이 흐린 사진만 미리 체크했습니다. 조금 흐린 사진은 체크하지 않고 보여 드립니다.",
            "바닥, 벽, 손가락처럼 알아볼 것이 거의 없는 사진입니다.",
            "거의 까맣거나 하얗게 날아간 사진입니다.",
            "10초 안에 이어 찍었거나 완전히 같은 사진입니다. 묶음마다 가장 선명한 한 장은 남깁니다.",
            "필요한 캡처가 섞여 있을 수 있어 체크하지 않았습니다. 지울 것만 골라 주세요.",
            "모바일 상품권은 유효기간이 지나도 구매 후 5년 안이면 환불되는 경우가 많습니다. 이미 쓴 것인지 확인하고 골라 주세요."};

    long id, size, modified, taken;
    int w, h, group;
    String path = "";
    boolean favorite, checked, best, noTime, kept;
    String code = "";
    int cat = NONE;
    Analyzer.Result r;

    Uri uri() { return ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id); }
}
