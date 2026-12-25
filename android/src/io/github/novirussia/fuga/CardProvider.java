package io.github.novirussia.fuga;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Entrega o cartão com a pontuação, só para leitura, ao aplicativo escolhido em "Compartilhar". */
public class CardProvider extends ContentProvider {
  static final Uri CARD = Uri.parse("content://io.github.novirussia.fuga.card/fuga-na-rodovia.png");

  static File file(Context context) {
    return new File(context.getCacheDir(), "fuga-na-rodovia.png");
  }

  @Override
  public boolean onCreate() {
    return true;
  }

  @Override
  public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
    if (!CARD.equals(uri) || !"r".equals(mode)) throw new FileNotFoundException();
    return ParcelFileDescriptor.open(file(getContext()), ParcelFileDescriptor.MODE_READ_ONLY);
  }

  @Override
  public Cursor query(Uri uri, String[] columns, String where, String[] args, String sort) {
    if (columns == null) columns = new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
    MatrixCursor cursor = new MatrixCursor(columns, 1);
    Object[] row = new Object[columns.length];
    for (int i = 0; i < columns.length; i++) {
      if (OpenableColumns.DISPLAY_NAME.equals(columns[i])) row[i] = "fuga-na-rodovia.png";
      else if (OpenableColumns.SIZE.equals(columns[i])) row[i] = file(getContext()).length();
    }
    cursor.addRow(row);
    return cursor;
  }

  @Override
  public String getType(Uri uri) {
    return "image/png";
  }

  @Override
  public Uri insert(Uri uri, ContentValues values) {
    return null;
  }

  @Override
  public int delete(Uri uri, String where, String[] args) {
    return 0;
  }

  @Override
  public int update(Uri uri, ContentValues values, String where, String[] args) {
    return 0;
  }
}
