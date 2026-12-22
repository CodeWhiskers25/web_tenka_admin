import { Pipe, PipeTransform } from '@angular/core';
import { toSentenceCase } from '../utils/to-sentence-case.util';

@Pipe({ name: 'sentenceCase' })
export class SentenceCasePipe implements PipeTransform {
  transform(value: unknown): unknown {
    return typeof value === 'string' ? toSentenceCase(value) : value;
  }
}
