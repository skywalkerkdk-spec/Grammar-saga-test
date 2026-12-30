package kr.mrkang.photocleaner;

import com.google.zxing.*;
import com.google.zxing.common.HybridBinarizer;

import java.util.Arrays;
import java.util.EnumMap;
import java.util.Map;

/** 사진 속 바코드·QR 찾기. 인터넷 없이 휴대폰 안에서만 읽고, 내용은 저장하지 않는다. */
final class Codes {
    /** "바코드", "QR" 또는 "" */
    static String find(int[] argb, int w, int h) {
        // EAN(책·상품 포장 바코드)은 일부러 뺐다. 쿠폰은 대부분 CODE 128이나 QR이다.
        Map<DecodeHintType, Object> hints = new EnumMap<>(DecodeHintType.class);
        hints.put(DecodeHintType.POSSIBLE_FORMATS, Arrays.asList(BarcodeFormat.CODE_128, BarcodeFormat.QR_CODE));
        hints.put(DecodeHintType.TRY_HARDER, Boolean.TRUE);
        try {
            Result r = new MultiFormatReader().decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(w, h, argb))), hints);
            if (r.getBarcodeFormat() == BarcodeFormat.QR_CODE) return "QR";
            return r.getText() != null && r.getText().length() >= 6 ? "바코드" : "";
        } catch (NotFoundException e) { return ""; }
    }
}
